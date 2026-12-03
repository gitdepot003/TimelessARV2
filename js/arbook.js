/*
 * AR Book - version 2
 *
 * Start-up
 *   1. Checks that the browser can run AR (camera access, WebGL).
 *   2. Downloads the image-target file, showing progress and offering a retry.
 *   3. Starts MindAR. If the camera cannot start, says why.
 *
 * Playback
 *   - One shared <video> and one shared <audio> element serve every target.
 *     A clip is requested only while its target is in view and is released a
 *     few seconds after the target is lost, so a phone holds one clip at most.
 *   - Nothing plays until the viewer taps the page.
 *   - Each video is shown at its own proportions, fitted inside its page.
 *   - A clip that cannot load or play brings the play button back with a
 *     short message.
 *
 * js/media.js holds the settings and the list of clips.
 */
(function () {
  "use strict";

  // How long a lost target's clip stays loaded in case tracking comes straight back.
  var UNLOAD_DELAY_MS = 4000;
  // A touch that travels further than this (CSS pixels) is a drag, not a tap.
  var TAP_SLOP_PX = 12;
  // Play button size. Everything on a target is measured in page widths.
  var BUTTON_SIZE = 0.2;
  // Page height / width for a target that media.js gives no "page" value for.
  var DEFAULT_PAGE = 0.6;
  // How long to wait for the AR view once the camera is on before giving up.
  var START_TIMEOUT_MS = 90000;

  var TEXT = {
    loading: "Loading",
    startingCamera: "Starting camera…",
    preparing: "Preparing the AR view…",
    clipLoading: "Loading…",
    clipFailed: "This clip couldn't be played on this device. Tap the page to try again.",
    clipOffline: "This clip couldn't be loaded. Check your connection, then tap the page to try again.",
    tapToPlay: "Tap the play button to start.",
    reload: "Reload",
    retry: "Try again"
  };

  var PROBLEMS = {
    engine: {
      title: "The AR viewer didn't load",
      body: "Check your internet connection, then reload the page."
    },
    noCameraApi: {
      title: "This browser can't open the camera",
      body: "Open this page in Chrome on Android or in Safari on iPhone. If you opened it from inside another app, use that app's “Open in browser” option."
    },
    noWebgl: {
      title: "This device can't show the AR view",
      body: "Update your browser, or try a different phone."
    },
    targets: {
      title: "The AR book didn't finish loading",
      body: "Check your internet connection, then try again."
    },
    cameraBlocked: {
      title: "Camera access is blocked",
      body: "Allow the camera for this site in your browser settings, then reload the page."
    },
    noCamera: {
      title: "No camera found",
      body: "This page needs a camera. Open it on a phone, or connect a webcam and reload."
    },
    cameraBusy: {
      title: "The camera is busy",
      body: "Close other apps or tabs that are using the camera, then reload the page."
    },
    cameraFailed: {
      title: "The camera couldn't start",
      body: "Reload the page to try again. If it keeps happening, open the page in Chrome on Android or in Safari on iPhone."
    },
    cameraStopped: {
      title: "The camera stopped",
      body: "Reload the page to carry on."
    },
    startFailed: {
      title: "The AR view couldn't start",
      body: "Close other apps and tabs to free up memory, then reload the page."
    }
  };

  var config = window.AR_BOOK;
  var scene = null;

  // ---- Screens: loading / problem cover, and the small message bar ---------

  var cover, coverTitle, coverBody, coverBar, coverFill, coverButton, toast;
  var coverAction = null;

  function element(tag, className, parent) {
    var el = document.createElement(tag);
    el.className = className;
    if (parent) { parent.appendChild(el); }
    return el;
  }

  function buildScreens() {
    cover = element("div", "ar-cover", document.body);
    var box = element("div", "ar-cover-box", cover);
    coverTitle = element("h1", "ar-cover-title", box);
    coverBody = element("p", "ar-cover-body", box);
    coverBar = element("div", "ar-cover-bar", box);
    coverFill = element("div", "ar-cover-fill", coverBar);
    coverButton = element("button", "ar-cover-button", box);
    coverButton.type = "button";
    coverButton.addEventListener("click", function () {
      if (coverAction) { coverAction(); }
    });
    toast = element("div", "ar-toast", document.body);
    toast.setAttribute("role", "status");
  }

  // Loading screen. "progress" is 0..1, or omitted for a plain message.
  function showStatus(text, progress) {
    var hasProgress = typeof progress === "number";
    coverTitle.style.display = "none";
    coverBody.textContent = hasProgress ? text + " " + Math.round(progress * 100) + "%" : text;
    coverBar.style.display = hasProgress ? "block" : "none";
    coverFill.style.width = hasProgress ? Math.round(progress * 100) + "%" : "0";
    coverButton.style.display = "none";
    cover.style.display = "flex";
  }

  // Problem screen. With "action" the button retries; otherwise it reloads.
  function showProblem(key, action) {
    var problem = PROBLEMS[key];
    coverTitle.textContent = problem.title;
    coverTitle.style.display = "block";
    coverBody.textContent = problem.body;
    coverBar.style.display = "none";
    coverButton.textContent = action ? TEXT.retry : TEXT.reload;
    coverButton.style.display = "inline-block";
    coverAction = action || function () { window.location.reload(); };
    cover.style.display = "flex";
    console.warn("AR Book: " + key);
  }

  function hideCover() {
    cover.style.display = "none";
  }

  function setToast(text) {
    if (toast.textContent !== text) { toast.textContent = text; }
    toast.style.display = text ? "block" : "none";
  }

  // ---- Start-up -----------------------------------------------------------

  var arSystem = null;
  var arReady = false;
  var cameraError = null;
  var targetsBlobUrl = "";
  var startTimer = 0;

  function hasWebgl() {
    try {
      var canvas = document.createElement("canvas");
      return !!(canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
    } catch (e) {
      return false;
    }
  }

  // MindAR only reports "camera failed". Remember the browser's own reason so
  // the message can say what to do about it, and note when the camera is on.
  function watchCamera() {
    var devices = navigator.mediaDevices;
    var original = devices.getUserMedia;
    try {
      devices.getUserMedia = function (constraints) {
        return original.call(devices, constraints).then(function (stream) {
          onCameraStarted();
          return stream;
        }, function (err) {
          cameraError = err;
          throw err;
        });
      };
    } catch (e) { /* not replaceable here: the camera message stays general */ }
  }

  // The camera is on; MindAR now unpacks the targets. If that never finishes,
  // stop waiting and say so.
  function onCameraStarted() {
    if (arReady) { return; }
    showStatus(TEXT.preparing);
    clearTimeout(startTimer);
    startTimer = setTimeout(function () {
      if (!arReady) { showProblem("startFailed"); }
    }, START_TIMEOUT_MS);
  }

  // A real target file starts with a MessagePack map. A server error page,
  // which this server sends with a normal "200 OK", does not.
  function looksLikeTargets(blob) {
    return new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onload = function () {
        var first = new Uint8Array(reader.result)[0];
        resolve(first >= 0x80 && first <= 0x8f);
      };
      reader.onerror = function () { resolve(false); };
      reader.readAsArrayBuffer(blob.slice(0, 1));
    });
  }

  // Download the target file with progress. It is kept as a Blob, which the
  // browser can hold outside the page's own memory.
  function downloadTargets(onProgress) {
    return new Promise(function (resolve, reject) {
      var info = config.targets;
      var request = new XMLHttpRequest();
      request.open("GET", info.url);
      request.responseType = "blob";
      request.onprogress = function (evt) {
        var total = info.bytes || (evt.lengthComputable ? evt.total : 0);
        if (total) { onProgress(Math.min(evt.loaded / total, 0.99)); }
      };
      request.onload = function () {
        if (request.status === 200 && request.response) {
          resolve(request.response);
        } else {
          reject(new Error("HTTP " + request.status));
        }
      };
      request.onerror = function () { reject(new Error("network error")); };
      request.onabort = function () { reject(new Error("aborted")); };
      request.send();
    });
  }

  function loadTargets() {
    showStatus(TEXT.loading, 0);
    downloadTargets(function (fraction) {
      showStatus(TEXT.loading, fraction);
    }).then(function (blob) {
      return looksLikeTargets(blob).then(function (ok) {
        if (!ok) { throw new Error("the server did not send the target file"); }
        targetsBlobUrl = URL.createObjectURL(blob);
        startAr();
      });
    }).catch(function (err) {
      console.warn("AR Book: target file failed to load", err);
      showProblem("targets", loadTargets);
    });
  }

  function startAr() {
    showStatus(TEXT.startingCamera);
    arSystem = scene.systems && scene.systems["mindar-image-system"];
    if (!arSystem) { showProblem("engine"); return; }
    // Hand MindAR the file that is already downloaded.
    arSystem.imageTargetSrc = targetsBlobUrl;
    if (scene.renderStarted) {
      arSystem.start();
    } else {
      scene.addEventListener("renderstart", function () { arSystem.start(); });
    }
  }

  function onArReady() {
    arReady = true;
    clearTimeout(startTimer);
    hideCover();
    if (targetsBlobUrl) {
      URL.revokeObjectURL(targetsBlobUrl);
      targetsBlobUrl = "";
    }
    // If the phone takes the camera away (a call, another app), say so.
    var stream = arSystem && arSystem.video && arSystem.video.srcObject;
    var track = stream && stream.getVideoTracks && stream.getVideoTracks()[0];
    if (track) {
      track.addEventListener("ended", function () { showProblem("cameraStopped"); });
    }
  }

  function onArError() {
    var name = cameraError && cameraError.name;
    if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") {
      showProblem("cameraBlocked");
    } else if (name === "NotFoundError" || name === "OverconstrainedError" || name === "DevicesNotFoundError") {
      showProblem("noCamera");
    } else if (name === "NotReadableError" || name === "AbortError" || name === "TrackStartError") {
      showProblem("cameraBusy");
    } else {
      showProblem("cameraFailed");
    }
  }

  function boot() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showProblem("noCameraApi");
      return;
    }
    if (!hasWebgl()) {
      showProblem("noWebgl");
      return;
    }
    watchCamera();
    scene.addEventListener("arReady", onArReady);
    scene.addEventListener("arError", onArError);
    // MindAR does not report a failure while it unpacks the targets; catch it here.
    window.addEventListener("unhandledrejection", function () {
      if (arSystem && !arReady && cover.style.display !== "none" && coverButton.style.display === "none") {
        showProblem("startFailed");
      }
    });
    loadTargets();
  }

  // ---- Shared media elements ----------------------------------------------

  var video, audio;

  function buildMedia() {
    video = document.createElement("video");
    video.id = "ar-video";
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("crossorigin", "anonymous"); // needed to draw the video in WebGL
    video.preload = "metadata";
    video.loop = true;
    video.style.display = "none";

    audio = document.createElement("audio");
    audio.id = "ar-audio";
    audio.preload = "metadata";
    audio.loop = true;

    document.body.appendChild(video);
    document.body.appendChild(audio);

    [video, audio].forEach(function (el) {
      ["loadedmetadata", "loadeddata", "canplay", "play", "playing", "pause", "waiting", "seeked", "emptied"]
        .forEach(function (type) { el.addEventListener(type, onMediaEvent); });
      el.addEventListener("error", onMediaError);
    });
  }

  // ---- One marker per target ----------------------------------------------

  var targets = [];

  function number(value, fallback) {
    return typeof value === "number" && isFinite(value) ? value : fallback;
  }

  function buildTargets() {
    Object.keys(config.media).forEach(function (key) {
      var media = config.media[key];
      var index = parseInt(key, 10);
      if (!media || (media.type !== "video" && media.type !== "audio")) { return; }

      var page = number(media.page, DEFAULT_PAGE);
      var x = number(media.x, 0);
      var y = number(media.y, 0);

      var marker = document.createElement("a-entity");
      marker.setAttribute("mindar-image-target", "targetIndex: " + index);

      // Tap area: the whole printed page. Never drawn.
      var hit = document.createElement("a-plane");
      hit.setAttribute("width", 1);
      hit.setAttribute("height", page);
      hit.setAttribute("material", "shader: flat");
      hit.setAttribute("visible", "false");
      marker.appendChild(hit);

      // Video surface. Sized to the clip's own shape once that is known.
      var screen = null;
      if (media.type === "video") {
        screen = document.createElement("a-plane");
        screen.setAttribute("width", 1);
        screen.setAttribute("height", Math.min(page, 0.5625));
        screen.setAttribute("position", x + " " + y + " 0");
        screen.setAttribute("material", "shader: flat");
        screen.setAttribute("visible", "false");
        marker.appendChild(screen);
      }

      var button = document.createElement("a-image");
      button.setAttribute("src", "#preview-image");
      button.setAttribute("position", x + " " + y + " 0.01");
      button.setAttribute("scale", BUTTON_SIZE + " " + BUTTON_SIZE + " " + BUTTON_SIZE);
      button.setAttribute("visible", "false");
      marker.appendChild(button);

      var target = {
        index: index,
        type: media.type,
        url: media.url || (config.mediaBase || "") + media.file,
        page: page,
        scale: number(media.scale, 1),
        hit: hit,
        screen: screen,
        button: button,
        textured: false
      };
      targets.push(target);

      marker.addEventListener("targetFound", function () { onFound(target); });
      marker.addEventListener("targetLost", function () { onLost(target); });
      scene.appendChild(marker);
    });
  }

  // ---- Playback state -----------------------------------------------------

  var active = null;    // target currently in view
  var loaded = null;    // target whose clip is in the shared element
  var notice = "";      // message to show until the next tap or target change
  var unloadTimer = 0;

  function elementFor(target) {
    return target.type === "video" ? video : audio;
  }

  function show(entity, visible) {
    if (entity && entity.object3D.visible !== visible) { entity.setAttribute("visible", visible); }
  }

  function hide(target) {
    show(target.screen, false);
    show(target.button, false);
  }

  // Free the decoder and the buffered data of whatever clip is loaded.
  function release() {
    clearTimeout(unloadTimer);
    if (!loaded) { return; }
    var el = elementFor(loaded);
    loaded = null;
    el.pause();
    el.removeAttribute("src");
    el.load();
  }

  // Give the video plane the clip's own proportions, as large as fits the page.
  function fitScreen(target) {
    if (!target.screen || !video.videoWidth || !video.videoHeight) { return; }
    var aspect = video.videoWidth / video.videoHeight;
    var width = 1;
    var height = 1 / aspect;
    if (height > target.page) {
      height = target.page;
      width = height * aspect;
    }
    target.screen.setAttribute("width", width * target.scale);
    target.screen.setAttribute("height", height * target.scale);
  }

  function render() {
    var target = active;
    if (!target) { setToast(""); return; }
    var el = elementFor(target);
    var idle = el.paused || !!el.error;
    // Only show the plane once this clip has a frame, so a frame from the
    // previous target can never flash up.
    show(target.screen, loaded === target && !el.error && el.readyState >= 2);
    show(target.button, idle);
    setToast(notice || (!idle && el.readyState < 3 ? TEXT.clipLoading : ""));
  }

  function onFound(target) {
    clearTimeout(unloadTimer);
    if (active && active !== target) { hide(active); }
    active = target;
    notice = "";
    var el = elementFor(target);
    if (loaded !== target || el.error) {
      release();
      loaded = target;
      el.src = target.url;
    } else {
      refreshTexture();
    }
    if (target.screen && !target.textured) {
      // All video planes share the one texture of the shared <video>.
      target.screen.setAttribute("material", "shader: flat; src: #ar-video");
      target.textured = true;
    }
    render();
  }

  function onLost(target) {
    hide(target);
    if (active !== target) { return; }
    active = null;
    notice = "";
    var el = elementFor(target);
    el.pause();
    try { el.currentTime = 0; } catch (e) { /* nothing loaded yet */ }
    render();
    unloadTimer = setTimeout(release, UNLOAD_DELAY_MS);
  }

  // ---- Video texture ------------------------------------------------------

  // Push the current video frame to the plane's texture.
  function refreshTexture() {
    if (!loaded || !loaded.screen) { return; }
    var mesh = loaded.screen.getObject3D("mesh");
    var map = mesh && mesh.material && mesh.material.map;
    if (map) { map.needsUpdate = true; }
  }

  // Keep the texture in step with playback. three.js does this as well; this
  // makes sure it carries on after the shared element switches to a new clip.
  var frameRequest = 0;
  function watchFrames() {
    if (typeof video.requestVideoFrameCallback !== "function") { return; }
    if (frameRequest) { video.cancelVideoFrameCallback(frameRequest); }
    var onFrame = function () {
      refreshTexture();
      frameRequest = video.requestVideoFrameCallback(onFrame);
    };
    frameRequest = video.requestVideoFrameCallback(onFrame);
  }

  // ---- Media events -------------------------------------------------------

  function onMediaEvent(evt) {
    var el = evt.target;
    if (el === video) {
      if (evt.type === "loadedmetadata" && loaded) { fitScreen(loaded); }
      if (evt.type === "loadedmetadata" || evt.type === "play") { watchFrames(); }
      if (evt.type === "loadeddata" || evt.type === "seeked" || evt.type === "playing") { refreshTexture(); }
    }
    if (active && elementFor(active) === el) { render(); }
  }

  function failureText(el) {
    // 2 = the download broke off; anything else = the file was refused or
    // this device cannot decode it.
    return el.error && el.error.code === 2 ? TEXT.clipOffline : TEXT.clipFailed;
  }

  function onMediaError(evt) {
    var el = evt.target;
    if (!loaded || elementFor(loaded) !== el || !el.error) { return; }
    console.warn("AR Book: clip failed to load", loaded.url, el.error.code, el.error.message);
    if (active === loaded) {
      notice = failureText(el);
      render();
    }
  }

  // ---- Taps ---------------------------------------------------------------

  var raycaster = null;
  var pointer = null;

  // True when the screen point lies on the target's page.
  function hits(target, point) {
    var camera = scene.camera;
    var canvas = scene.canvas;
    if (!camera || !canvas) { return false; }
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) { return false; }
    if (!raycaster) {
      raycaster = new THREE.Raycaster();
      pointer = new THREE.Vector2();
    }
    pointer.x = ((point.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((point.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(target.hit.object3D, true).length > 0;
  }

  // Must run inside the tap's own event handler so the browser allows sound.
  function onTap(point) {
    var target = active;
    if (!target || !arReady || cover.style.display !== "none" || !hits(target, point)) { return; }
    var el = elementFor(target);
    if (!el.paused && !el.error) { return; } // already playing or starting
    notice = "";
    if (loaded !== target || el.error) {
      loaded = target;
      el.src = target.url;
    }
    var started = el.play();
    render();
    if (started && typeof started.catch === "function") {
      started.catch(function (err) {
        if (active !== target || err.name === "AbortError") { return; }
        console.warn("AR Book: play() was refused", err.name, err.message);
        notice = err.name === "NotAllowedError" ? TEXT.tapToPlay : failureText(el);
        render();
      });
    }
  }

  function listenForTaps() {
    var touchStart = null;
    window.addEventListener("touchstart", function (evt) {
      var touch = evt.changedTouches[0];
      touchStart = evt.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
    }, { passive: true, capture: true });

    window.addEventListener("touchend", function (evt) {
      var from = touchStart;
      var touch = evt.changedTouches[0];
      touchStart = null;
      if (!from || !touch) { return; }
      var dx = touch.clientX - from.x;
      var dy = touch.clientY - from.y;
      if (Math.sqrt(dx * dx + dy * dy) > TAP_SLOP_PX) { return; }
      onTap(touch);
    }, { passive: true, capture: true });

    window.addEventListener("click", onTap, true);
  }

  // ---- Housekeeping -------------------------------------------------------

  function listenForPageChanges() {
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (loaded) { elementFor(loaded).pause(); }
      } else if (arReady && arSystem && arSystem.video && arSystem.video.paused) {
        // Some phones pause the camera picture while the page is in the background.
        var resumed = arSystem.video.play();
        if (resumed && typeof resumed.catch === "function") { resumed.catch(function () {}); }
      }
    });
    window.addEventListener("pagehide", release);
  }

  // ---- Go -----------------------------------------------------------------

  function start() {
    buildScreens();
    scene = document.querySelector("a-scene");
    if (!window.AFRAME || !scene || !config || !config.media || !config.targets) {
      showProblem("engine");
      return;
    }
    buildMedia();
    buildTargets();
    listenForTaps();
    listenForPageChanges();
    boot();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
