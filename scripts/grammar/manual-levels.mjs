// Dữ liệu sửa tay cho bank ngữ pháp. build-questions.mjs đọc file này; cách
// dùng từng mục ghi ở chỗ nó được áp trong build-questions.mjs.

/** Câu không đưa lên web. Ẩn SAU khi chấm điểm nên thẻ khác không bị xáo. */
export const HIDDEN = {
  // Trùng y hệt một câu khác (giữ bản đầu)
  d0898: "trùng d0868", d0897: "trùng d0872", d0902: "trùng d0870", d0900: "trùng d0869",
  d0904: "trùng d0871", d0901: "trùng d0874", d0896: "trùng d0867", d0899: "trùng d0873",
  d0903: "trùng d0875", q0347: "trùng d0870", q0348: "trùng d0875", q0344: "trùng d0894",
  q0346: "trùng d0869", q0349: "trùng d0871", q0350: "trùng d0876",
  // Nằm trong thẻ MĐQH / Mệnh đề danh ngữ nhưng không thuộc chủ điểm đó
  q1443: "liên từ while", q1393: "liên từ while", q1494: "liên từ while", q1468: "liên từ while",
  q1418: "liên từ while", q1405: "trạng từ now", q1430: "trạng từ now", q1505: "trạng từ now",
  q1480: "trạng từ now", q1367: "danh từ interest", q1491: "chia thì", q1483: "chia thì",
  q1499: "chia thì", d0912: "câu hỏi trực tiếp đảo ngữ", d0877: "đại từ bất định anyone",
};

/** Đáp án bị dính ghi chú khi bóc từ Docs. Sửa lúc xuất, sau khi chấm điểm. */
export const OPTION_FIXES = {
  d0078: { B: "is undergoing" },
  d0161: { D: "inexperienced" },
  d0164: { C: "Persistent" },
};

/** Khoá đáp án sai (lời giải nói một đằng, key một nẻo). Sửa lúc xuất. */
export const ANSWER_FIXES = {
  q_relative_test10_11: "B", // lời giải: whose chỉ sở hữu
};

/**
 * Mức Dễ(1) / TB(2) / Khó(3) xếp tay cho từng câu của thẻ. Thẻ có ở đây thì
 * bỏ bậc tự dò trong tiers.mjs: test xếp theo mức rồi theo nhóm (đúng thứ tự
 * trong mảng), nhãn câu lấy thẳng từ mức. Câu nằm trong danh sách của thẻ nào
 * thì thuộc thẻ đó, kể cả khi nguồn ghi thẻ khác (câu mệnh đề danh ngữ lẫn
 * trong MĐQH được chuyển sang thẻ Mệnh đề danh ngữ như vậy). `mixWithPrevious`
 * cho nhóm đi cùng bước với nhóm ngay trước nó, test trộn hai dạng.
 * Định nghĩa từng mức: docs/grammar-levels.md.
 */
export const MANUAL_LEVELS = {
  "MĐQH": [
    { level: 1, group: "chủ ngữ", ids: [
        "q0322", "q0325", "q0331", "q0332", "q0336", "q1362", "q1371", "q1376", "q1377", "q1379",
        "q1381", "q1385", "q1389", "q1395", "q1398", "q1400", "q1406", "q1410", "q1414", "q1420",
        "q1425", "q1431", "q1435", "q1439", "q1450", "q1456", "q1460", "q1464", "q1470", "q1475",
        "q1481", "q1485", "q1490", "q1493", "q1500", "q_relative_test10_09",
        "q_relative_test10_23", "q_relative_test9_04", "q_relative_test9_12",
        "q_relative_test9_17", "q_relative_test9_20", "q_relative_test9_24", "q_test11_mdqh_11",
        "q_test11_mdqh_17", "q_test11_mdqh_24", "q_test12_mdqh_07", "q_test12_mdqh_13",
        "q_test12_mdqh_19", "q_test12_mdqh_22", "q_test13_mdqh_06", "q_test13_mdqh_11",
        "q_test13_mdqh_20", "q_test13_mdqh_25",
    ] },
    { level: 1, group: "tân ngữ", mixWithPrevious: true, ids: [
        "q1364", "q1390", "q1404", "q1415", "q1429", "q1454", "q1465", "q1479", "q1504",
        "q_relative_test10_06", "q_relative_test10_12", "q_relative_test9_09", "q_test11_mdqh_03",
        "q_test13_mdqh_13",
    ] },
    { level: 2, group: "chia động từ trong MĐQH", ids: [
        "q0335", "q0341", "q0343", "q0355", "q1365", "q_relative_test10_04",
    ] },
    { level: 2, group: "whose", ids: [
        "q0321", "q0324", "q0339", "q0340", "q0354", "q0360", "q1369", "q1374", "q1378", "q1394",
        "q1419", "q1444", "q1469", "q1495", "q_relative_test10_01", "q_relative_test10_11",
        "q_relative_test10_21", "q_relative_test9_01", "q_relative_test9_06",
        "q_relative_test9_16", "q_relative_test9_21", "q_test11_mdqh_05", "q_test11_mdqh_13",
        "q_test11_mdqh_22", "q_test12_mdqh_01", "q_test12_mdqh_09", "q_test12_mdqh_18",
        "q_test13_mdqh_01", "q_test13_mdqh_09", "q_test13_mdqh_16", "q_test13_mdqh_23",
    ] },
    { level: 2, group: "trạng từ quan hệ", ids: [
        "q1455", "q_relative_test10_10", "q_relative_test10_16", "q_relative_test10_18",
        "q_relative_test10_24", "q_relative_test9_05", "q_relative_test9_11",
        "q_relative_test9_19", "q_test11_mdqh_07", "q_test11_mdqh_14", "q_test11_mdqh_19",
        "q_test11_mdqh_25", "q_test12_mdqh_06", "q_test12_mdqh_10", "q_test12_mdqh_15",
        "q_test12_mdqh_21", "q_test13_mdqh_07", "q_test13_mdqh_08", "q_test13_mdqh_15",
        "q_test13_mdqh_18",
    ] },
    { level: 2, group: "MĐQH không xác định", ids: [
        "q0323", "q0333", "q0338", "q0356", "q1372", "q1375", "q1382", "q1387", "q1403", "q1407",
        "q1412", "q1423", "q1428", "q1432", "q1437", "q1448", "q1453", "q1458", "q1462", "q1473",
        "q1478", "q1486", "q1487", "q1498", "q1503", "q_relative_test10_03",
        "q_relative_test10_07", "q_relative_test10_15", "q_relative_test9_02",
        "q_relative_test9_07", "q_relative_test9_13", "q_relative_test9_23", "q_test11_mdqh_01",
        "q_test11_mdqh_06", "q_test11_mdqh_20", "q_test12_mdqh_05", "q_test12_mdqh_24",
        "q_test13_mdqh_04", "q_test13_mdqh_19",
    ] },
    { level: 2, group: "rút gọn có dấu hiệu rõ", ids: [
        "q0326", "q0327", "q0328", "q0329", "q0342", "q1361", "q1386", "q1391", "q1396", "q1401",
        "q1411", "q1416", "q1421", "q1426", "q1436", "q1441", "q1446", "q1451", "q1461", "q1466",
        "q1471", "q1476", "q1484", "q1501", "q_relative_test10_19", "q_relative_test10_20",
        "q_relative_test10_22", "q_relative_test10_25", "q_relative_test9_08",
        "q_relative_test9_14", "q_relative_test9_22", "q_relative_test9_25", "q_test11_mdqh_15",
        "q_test11_mdqh_16", "q_test12_mdqh_11", "q_test12_mdqh_14", "q_test12_mdqh_23",
        "q_test12_mdqh_25", "q_test13_mdqh_10", "q_test13_mdqh_17", "q_test13_mdqh_21",
        "q_test13_mdqh_24",
    ] },
    { level: 3, group: "whoever / whichever / anyone", ids: [
        "q0353", "q1370", "q1380",
    ] },
    { level: 3, group: "giới từ + whom/which", ids: [
        "q0334", "q0352", "q1373", "q1440", "q_relative_test9_15", "q_test11_mdqh_10",
        "q_test11_mdqh_12", "q_test12_mdqh_03", "q_test12_mdqh_12", "q_test13_mdqh_03",
        "q_test13_mdqh_22",
    ] },
    { level: 3, group: "cấu trúc đặc biệt (the way, those who, which thay mệnh đề, lược đại từ)", ids: [
        "q0337", "q0351", "q0358", "q1445", "q_test12_mdqh_16", "q_test13_mdqh_12",
    ] },
    { level: 3, group: "rút gọn khó / mệnh đề phân từ", ids: [
        "q0330", "q0359", "q1384", "q1409", "q1434", "q1459", "q1489", "q1496",
        "q_relative_test10_02", "q_relative_test10_05", "q_relative_test10_08",
        "q_relative_test10_13", "q_relative_test10_14", "q_relative_test10_17",
        "q_relative_test9_03", "q_relative_test9_10", "q_relative_test9_18", "q_test11_mdqh_02",
        "q_test11_mdqh_04", "q_test11_mdqh_08", "q_test11_mdqh_09", "q_test11_mdqh_18",
        "q_test11_mdqh_21", "q_test11_mdqh_23", "q_test12_mdqh_02", "q_test12_mdqh_04",
        "q_test12_mdqh_08", "q_test12_mdqh_17", "q_test12_mdqh_20", "q_test13_mdqh_02",
        "q_test13_mdqh_05", "q_test13_mdqh_14",
    ] },
  ],
  "Mệnh đề danh ngữ": [
    { level: 1, group: "that sau động từ", ids: [
        "d0868", "d0881", "d0889", "d0891", "q1399", "q1417", "q1424", "q1442", "q1449", "q1474",
        "q1497",
    ] },
    { level: 1, group: "what làm tân ngữ", ids: [
        "d0872", "d0888",
    ] },
    { level: 1, group: "wh- sau động từ", ids: [
        "d0869", "d0870", "d0880", "d0882", "d0894", "d0916", "q1388", "q1397", "q1413", "q1422",
        "q1438", "q1447", "q1463", "q1472", "q1488", "q1492",
    ] },
    { level: 2, group: "what đầu câu / what thay that", ids: [
        "d0879", "d0884", "d0885", "d0886", "d0887",
    ] },
    { level: 2, group: "who làm chủ ngữ trong mệnh đề", ids: [
        "d0893", "q1368",
    ] },
    { level: 2, group: "trật tự từ câu hỏi gián tiếp", ids: [
        "d0907", "d0908", "d0913",
    ] },
    { level: 2, group: "whether / if", ids: [
        "d0867", "d0873", "d0878", "d0883", "d0890", "q1363", "q1383", "q1392", "q1408", "q1433",
        "q1457", "q1467", "q1482",
    ] },
    { level: 2, group: "which + N / which of", ids: [
        "q1366", "q1402", "q1427", "q1452", "q1477", "q1502",
    ] },
    { level: 2, group: "giới từ + wh-", ids: [
        "d0871", "d0892",
    ] },
    { level: 3, group: "mệnh đề chủ ngữ (đáp án cả cụm)", ids: [
        "d0906", "d0909", "d0914",
    ] },
    { level: 3, group: "whether… or not / if or not", ids: [
        "d0874", "d0910", "d0911",
    ] },
    { level: 3, group: "giới từ + mệnh đề", ids: [
        "d0915",
    ] },
    { level: 3, group: "whoever / anyone / everyone", ids: [
        "d0875", "d0895", "q0345",
    ] },
    { level: 3, group: "giả định / the fact that", ids: [
        "d0876", "d0905", "q0357",
    ] },
  ],
};
