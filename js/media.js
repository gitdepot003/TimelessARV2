/*
 * AR Book - settings and clips (version 2).
 * Read by js/arbook.js.
 */
window.AR_BOOK = {
  // Folder that holds the clips listed below.
  // Test build: the clips are in this repository's media folder.
  // On the real site this is "https://d2wgmlzg2z28oi.cloudfront.net/v2/".
  mediaBase: "media/",

  // Image-target file. "bytes" is its size and only drives the loading percentage.
  // To go back to the full-size target file, use:
  //   targets: { url: "assets/targets.mind", bytes: 62868523 },
  targets: { url: "assets/targets.v2.mind", bytes: 37915225 },

  // One entry per image target, in the order of the target file.
  //   type  "video" or "audio"
  //   file  file name inside mediaBase
  //   page  height of the printed target divided by its width
  // Optional: scale (1 fits the page), x and y (shift, in page widths).
  // The comment on each line is the original file the clip was made from.
  media: {
    0: { type: "video", file: "00.mp4", page: 0.5651 },        // 11_12_Taj_AR Transition_001.mp4
    1: { type: "video", file: "01.mp4", page: 0.7067 },        // 20_21_Police Station_AR Transition_002.mp4
    2: { type: "video", file: "02.mp4", page: 0.7021 },        // 30_31_Flora Fountain_AR Transition_001.mp4
    3: { type: "video", file: "03.mp4", page: 0.7015 },        // 36_Horniman_AR Transition_002.mp4
    4: { type: "video", file: "04.mp4", page: 0.6992 },        // 44_45_Rajabhai_AR Transition_001.mp4
    5: { type: "video", file: "05.mp4", page: 0.7014 },        // 60_61_61_Art Deco_AR Transitions_002.mp4
    6: { type: "video", file: "06.mp4", page: 0.7062 },        // 62_63_64_MCGM_AR Transition_001.mp4
    7: { type: "video", file: "07.mp4", page: 0.6994 },        // 64_65_Train Station_AR Transition_002.mp4
    8: { type: "video", file: "08.mp4", page: 0.7031 },        // 80_81_Banganga_AR Transition_001.mp4
    9: { type: "video", file: "09.mp4", page: 0.7003 },        // High Court_AR Transition_001.mp4
    10: { type: "audio", file: "10.mp3", page: 0.7092 },       // Pg 52-53_ Mumbai_s Art Deco [Rajjab Mahal].mp3
    11: { type: "video", file: "11.mp4", page: 0.7082 },       // Pg 6-7_ Formation of Mumbai.mp4
    12: { type: "video", file: "12.mp4", page: 1.4163 },       // Pg 8.mp4
    13: { type: "video", file: "13.mp4", page: 1.4163 },       // Pg 10_ Why Gateway was built.mp4
    14: { type: "video", file: "14.mp4", page: 0.7082 },       // Pg 16-17_ Riyhad Kundanmal, architect and polo player.mp4
    15: { type: "video", file: "15.mp4", page: 0.7082 },       // Pg 18-19_ Fort, Nariyal Pani vendor.mp4
    16: { type: "video", file: "16.mp4", page: 0.7082 },       // Pg 20-21_ Police Headquarters.mp4
    17: { type: "video", file: "17.mp4", page: 1.4163 },       // Pg 22_ CSMVS.mp4
    18: { type: "video", file: "18.mp4", page: 0.7082 },       // Pg 24-25_ David Sassoon Library.mp4
    19: { type: "video", file: "19.mp4", page: 0.7082 },       // Pg 26-27_ Kala Ghoda.mp4
    20: { type: "video", file: "20.mp4", page: 1.4163 },       // Pg 28_ Volga Paan, Fort.mp4
    21: { type: "audio", file: "21.mp3", page: 1.4163 },       // Pg 29_ Amrish Arora, MD of Fountain Hospitality Pvt Ltd., on Fountain Sizzlers.mp3
    22: { type: "video", file: "22.mp4", page: 0.7082 },       // Pg 30-31_ Flora Fountain.mp4
    23: { type: "video", file: "23.mp4", page: 0.7082 },       // Pg 32-33_ Point Zero.mp4
    24: { type: "video", file: "24.mp4", page: 1.4184 },       // Pg 34_ Vikas Dilawari in conversation with Anjana on the Uppercase podcast.mp4
    25: { type: "video", file: "25.mp4", page: 0.7092 },       // Pg 36-37_ Horniman Circle.mp4
    26: { type: "video", file: "26.mp4", page: 0.7092 },       // Pg 40-41-42_ Oval Maidan.mp4
    27: { type: "video", file: "27.mp4", page: 1.4184 },       // Pg 43_ Sugarcane Juice vendor.mp4
    28: { type: "video", file: "28.mp4", page: 0.7092 },       // Pg 44-45-46_ Rajabai Clock Towers.mp4
    29: { type: "video", file: "29.mp4", page: 0.7092 },       // Pg 48-49_ The Bombay High Court.mp4
    30: { type: "video", file: "30.mp4", page: 0.7092 },       // Pg 50-51_ Empress Court.mp4
    31: { type: "audio", file: "31.mp3", page: 0.7092 },       // Pg 52-53_ Mumbai_s Art Deco [Rajjab Mahal].mp3
    32: { type: "audio", file: "32.mp3", page: 0.7092 },       // Pg 54-55_ Mumbai_s Art Deco.mp3
    33: { type: "video", file: "33.mp4", page: 1.4184 },       // Pg 56-57_ Eros Cinema.mp4
    34: { type: "audio", file: "34.mp3", page: 0.7092 },       // Pg 58_ Eros Cinema and Art Deco.mp3
    35: { type: "video", file: "35.mp4", page: 1.4184 },       // Pg 59_ Shiv Shanti Building.mp4
    36: { type: "video", file: "36.mp4", page: 1.4184 },       // Pg 60_ Western Railway Building.mp4
    37: { type: "video", file: "37.mp4", page: 1.4184 },       // Pg 61_ Civic Quarter.mp4
    38: { type: "video", file: "38.mp4", page: 1.4184 },       // Pg 62-63_ BMC.mp4
    39: { type: "video", file: "39.mp4", page: 0.7092 },       // Pg 64_ CSMT.mp4
    40: { type: "video", file: "40.mp4", page: 1.4184 },       // Pg 65_ CSMT.mp4
    41: { type: "video", file: "41.mp4", page: 0.7092 },       // Pg 66-67_ CSMT area walkthrough.mp4
    42: { type: "video", file: "42.mp4", page: 0.7092 },       // Pg 68-69_ Fort.mp4
    43: { type: "audio", file: "43.mp3", page: 0.7092 },       // Pg 70-71_ Khushnaz Turner, Luxury Influencer, on the Parsi community.mp3
    44: { type: "video", file: "44.mp4", page: 0.7092 },       // Pg 72-73_ GPO.mp4
    45: { type: "video", file: "45.mp4", page: 0.7092 },       // Pg 77-78_ Crawford Market.mp4
    46: { type: "video", file: "46.mp4", page: 0.7092 },       // Pg 80-81_ Banganga.mp4
    47: { type: "video", file: "47.mp4", page: 0.7092 },       // Pg 82-83_ Banganga.mp4
    48: { type: "audio", file: "48.mp3", page: 1.4184 },       // Pg 84_ Jain Temple.mp3
    49: { type: "video", file: "49.mp4", page: 1.4184 },       // Pg 85_ Hanging Garden.mp4
    50: { type: "video", file: "50.mp4", page: 0.7092 },       // Pg 86-87_ Old Women_s Shoe, Hanging Garden.mp4
    51: { type: "video", file: "51.mp4", page: 0.7092 },       // Pg 88-89_ Chowpatty.mp4
    52: { type: "video", file: "52.mp4", page: 1.4184 },       // Pg 90_ Haji Ali.mp4
    53: { type: "video", file: "53.mp4", page: 1.4184 },       // Pg 91_ Haji Ali.mp4
    54: { type: "video", file: "54.mp4", page: 1.4184 },       // Pg 92.mp4
    55: { type: "video", file: "55.mp4", page: 1.4184 },       // Pg 93.mp4
    56: { type: "video", file: "56.mp4", page: 1.4184 },       // Pg 94_ Dhobi Ghaat.mp4
    57: { type: "video", file: "57.mp4", page: 1.4184 },       // Pg 95_ Dhobi Ghaat.mp4
    58: { type: "video", file: "58.mp4", page: 0.7092 },       // Pg 96-97_ Siddhivinayak Temple.mp4
    59: { type: "audio", file: "59.mp3", page: 0.7092 }        // Pg 98-99_ Siddhivinayak Temple.mp3
  }
};
