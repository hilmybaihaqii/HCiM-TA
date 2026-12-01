export const BIOMARKERS = [
  { id: 'qNet', name: 'qNet', unit: 'ratio to control', cat: 'Voltage Integration' },
  { id: 'dvdtmax', name: 'dvdtmax', unit: 'ratio to control', cat: 'Depolarization Rate' },
  { id: 'vmax', name: 'vmax', unit: 'ratio to control', cat: 'Action Potential' },
  { id: 'vrest', name: 'vrest', unit: 'ratio to control', cat: 'Action Potential' },
  { id: 'APD50', name: 'APD50', unit: 'ratio to control', cat: 'Duration Metrics' },
  { id: 'APD90', name: 'APD90', unit: 'ratio to control', cat: 'Duration Metrics' },
  { id: 'max_dv', name: 'max_dv', unit: 'ratio to control', cat: 'Depolarization Rate' },
  { id: 'camax', name: 'camax', unit: 'ratio to control', cat: 'Calcium Kinetics' },
  { id: 'carest', name: 'carest', unit: 'ratio to control', cat: 'Calcium Kinetics' },
  { id: 'CaTD50', name: 'CaTD50', unit: 'ratio to control', cat: 'Calcium Kinetics' },
  { id: 'CaTD90', name: 'CaTD90', unit: 'ratio to control', cat: 'Calcium Kinetics' }
];

/*
 * Pilihan obat untuk Digital Lab: 28 obat CiPA (12 training, 16 testing) dari dataset skripsi.
 * Tiap obat punya 2.000 sampel per sumber data. Yang disimpan di sini satu sampel nyata per sumber:
 * sampel yang ke-11 biomarkernya paling dekat dengan median obat itu (jarak dinormalisasi per
 * biomarker). Baris berisi #VALUE! di dataset dilewati. Nilai = rasio terhadap sel tanpa obat.
 * Dibuat dari *_training_scaled_rev.csv & *_testing_scaled_rev.csv (manual, chantest, nanion).
 */
export type DataSource = 'manual' | 'chantest' | 'nanion';
export type RiskLevel = 'low' | 'intermediate' | 'high';
export type DrugSet = 'training' | 'testing';

export const DATA_SOURCES: { id: DataSource; label: string }[] = [
  { id: 'manual', label: 'Manual' },
  { id: 'chantest', label: 'ChanTest' },
  { id: 'nanion', label: 'Nanion' },
];

export type Compound = {
  id: string;
  name: string;
  /** Kelas obat */
  type: string;
  /** Label risiko CiPA dari dataset */
  risk: RiskLevel;
  /** Dipakai untuk melatih model (training) atau tidak pernah dilihat model (testing) */
  set: DrugSet;
  /** 11 biomarker, satu sampel per sumber data */
  values: Record<DataSource, number[]>;
};

export const COMPOUND_LIBRARY: Compound[] = [
  {
    id: 'bepridil',
    name: 'Bepridil',
    type: 'Antianginal',
    risk: 'high',
    set: 'training',
    values: {
      manual: [0.642379, 0.998919, 1.00059, -1.0001, 1.41176, 1.46379, -0.657038, 0.962325, 0.997, 1.19269, 1.08471],
      chantest: [0.670072, 1.00111, 1.00625, -1.00005, 1.40126, 1.4569, -0.666283, 1.04577, 1.01, 1.12708, 1.05406],
      nanion: [0.721636, 0.99866, 1.00146, -1.00007, 1.3834, 1.43793, -0.676942, 1.05364, 1.01, 1.1088, 1.04787],
    },
  },
  {
    id: 'dofetilide',
    name: 'Dofetilide',
    type: 'Antiarrhythmic',
    risk: 'high',
    set: 'training',
    values: {
      manual: [0.725871, 0.998274, 1.00279, -1.00001, 1.28361, 1.30862, -0.753006, 1.04568, 1.01, 1.0789, 1.02996],
      chantest: [0.717964, 1.00058, 1.00637, -1.00001, 1.28466, 1.31121, -0.749177, 1.04057, 1.01, 1.08638, 1.03237],
      nanion: [0.717712, 1.00057, 1.00654, -1.00001, 1.28571, 1.31034, -0.748623, 1.04051, 1.01, 1.08638, 1.03237],
    },
  },
  {
    id: 'quinidine',
    name: 'Quinidine',
    type: 'Antiarrhythmic',
    risk: 'high',
    set: 'training',
    values: {
      manual: [0.558256, 0.906167, 0.928837, -1.00039, 1.99055, 2.2181, -0.268986, 0.984969, 0.971, 1.22093, 1.22727],
      chantest: [0.75677, 0.937213, 0.950672, -1.00029, 1.85714, 2.1181, -0.29764, 1.21521, 1.01, 0.990033, 1.13326],
      nanion: [0.584067, 0.959095, 0.96961, -1.00022, 1.94328, 2.25172, -0.236902, 1.15243, 1.0025, 1.05897, 1.20213],
    },
  },
  {
    id: 'sotalol',
    name: 'Sotalol',
    type: 'Antiarrhythmic',
    risk: 'high',
    set: 'training',
    values: {
      manual: [0.801893, 0.999719, 1.00098, -0.999975, 1.21218, 1.26034, -0.773426, 1.03751, 1.01, 1.06146, 1.02066],
      chantest: [0.797369, 0.999576, 1.00178, -0.999968, 1.21324, 1.26034, -0.774391, 1.04828, 1.01, 1.05399, 1.01722],
      nanion: [0.79715, 0.999667, 1.00193, -0.999968, 1.21324, 1.2569, -0.774078, 1.04917, 1.015, 1.05399, 1.01687],
    },
  },
  {
    id: 'chlorpromazine',
    name: 'Chlorpromazine',
    type: 'Antipsychotic',
    risk: 'intermediate',
    set: 'training',
    values: {
      manual: [0.950937, 0.999918, 0.997994, -1.00001, 1.07038, 1.08707, -0.902967, 0.997096, 1, 1.02824, 1.01171],
      chantest: [0.946928, 0.999677, 0.998922, -1, 1.07143, 1.08793, -0.903345, 1.01531, 1, 1.01661, 1.00517],
      nanion: [0.984214, 0.998764, 0.994347, -1.00003, 1.06092, 1.07672, -0.912458, 1.00081, 1, 1.02159, 1.00826],
    },
  },
  {
    id: 'cisapride',
    name: 'Cisapride',
    type: 'Prokinetic',
    risk: 'intermediate',
    set: 'training',
    values: {
      manual: [0.867757, 0.99971, 1.00187, -0.99999, 1.1313, 1.14397, -0.858914, 1.02848, 1.01, 1.03322, 1.00999],
      chantest: [0.869027, 0.999965, 1.00225, -0.999991, 1.13025, 1.14569, -0.857683, 1.02733, 1.01, 1.03405, 1.01033],
      nanion: [0.867214, 1.00003, 1.00249, -0.99999, 1.1313, 1.14569, -0.856644, 1.02733, 1.0075, 1.03405, 1.01067],
    },
  },
  {
    id: 'ondansetron',
    name: 'Ondansetron',
    type: 'Antiemetic',
    risk: 'intermediate',
    set: 'training',
    values: {
      manual: [0.894822, 0.999585, 0.99633, -1.00001, 1.13445, 1.17328, -0.829633, 0.997753, 1, 1.05316, 1.02101],
      chantest: [0.89325, 0.999419, 0.997385, -0.999992, 1.1334, 1.1681, -0.832366, 1.01473, 1.01, 1.04153, 1.01446],
      nanion: [0.897979, 0.998793, 0.997526, -0.999978, 1.13445, 1.16983, -0.834674, 1.04189, 1.0125, 1.02658, 1.00585],
    },
  },
  {
    id: 'terfenadine',
    name: 'Terfenadine',
    type: 'Antihistamine',
    risk: 'intermediate',
    set: 'training',
    values: {
      manual: [0.867781, 1.00013, 0.998114, -1.00005, 1.14811, 1.16121, -0.840781, 0.971624, 0.997, 1.07309, 1.03202],
      chantest: [0.887594, 1.00042, 1.00173, -1.00002, 1.14286, 1.15603, -0.850583, 1.02475, 1.01, 1.03987, 1.01309],
      nanion: [0.859681, 1.00023, 1.00262, -1.00001, 1.15126, 1.16293, -0.845656, 1.02728, 1.01, 1.04236, 1.01377],
    },
  },
  {
    id: 'diltiazem',
    name: 'Diltiazem',
    type: 'Calcium Channel Blocker',
    risk: 'low',
    set: 'training',
    values: {
      manual: [1.32579, 1.0021, 0.942291, -1.00074, 0.856092, 0.884483, -0.939632, 0.547914, 0.84, 1.03488, 1.09745],
      chantest: [1.04045, 0.999422, 0.996377, -1.00002, 0.994748, 1, -0.987771, 0.99907, 1, 0.999169, 1],
      nanion: [1.04734, 1.00013, 0.993065, -1.00007, 0.991597, 1, -0.98109, 0.938644, 0.987, 1.03073, 1.01963],
    },
  },
  {
    id: 'mexiletine',
    name: 'Mexiletine',
    type: 'Antiarrhythmic',
    risk: 'low',
    set: 'training',
    values: {
      manual: [1.29407, 0.985759, 0.940552, -1.00034, 1.01786, 1.06466, -0.893474, 0.865688, 0.965, 1.07143, 1.04511],
      chantest: [1.3376, 0.987354, 0.95283, -1.00024, 0.99895, 1.04052, -0.932014, 0.986349, 0.992, 0.995847, 1],
      nanion: [1.18962, 0.980953, 0.95672, -1.00012, 1.05987, 1.09741, -0.900139, 1.08914, 1.01, 0.960963, 0.975895],
    },
  },
  {
    id: 'ranolazine',
    name: 'Ranolazine',
    type: 'Antianginal',
    risk: 'low',
    set: 'training',
    values: {
      manual: [1.06265, 0.999045, 0.989234, -1.00007, 1.14706, 1.20517, -0.794199, 1.05106, 1.01, 1.02409, 1.00413],
      chantest: [1.09567, 0.993612, 0.977248, -1.00009, 1.1355, 1.19224, -0.809438, 1.06723, 1.01, 1.00748, 0.996212],
      nanion: [1.05064, 0.996428, 0.984375, -1.00006, 1.14811, 1.20948, -0.798991, 1.0579, 1.0125, 1.01827, 1.00172],
    },
  },
  {
    id: 'verapamil',
    name: 'Verapamil',
    type: 'Calcium Channel Blocker',
    risk: 'low',
    set: 'training',
    values: {
      manual: [1.06467, 1.00084, 0.957364, -1.00046, 1.08088, 1.10948, -0.795293, 0.660342, 0.9, 1.1902, 1.12879],
      chantest: [1.01364, 1.00054, 0.984012, -1.00018, 1.09769, 1.12155, -0.84319, 0.867449, 0.971, 1.11628, 1.06164],
      nanion: [1.09557, 0.999135, 0.954445, -1.00044, 1.07143, 1.10086, -0.807609, 0.684032, 0.9095, 1.18688, 1.12156],
    },
  },
  {
    id: 'azimilide',
    name: 'Azimilide',
    type: 'Antiarrhythmic',
    risk: 'high',
    set: 'testing',
    values: {
      manual: [0.679172, 0.999567, 0.998878, -1.00002, 1.37395, 1.4569, -0.659215, 1.01195, 1.01, 1.14452, 1.06129],
      chantest: [0.661579, 1.0001, 1.00413, -0.999982, 1.3792, 1.46121, -0.661855, 1.06051, 1.02, 1.1088, 1.0458],
      nanion: [0.647022, 0.998775, 1.00212, -0.999976, 1.38655, 1.46983, -0.659304, 1.06748, 1.02, 1.10548, 1.04545],
    },
  },
  {
    id: 'disopyramide',
    name: 'Disopyramide',
    type: 'Antiarrhythmic',
    risk: 'high',
    set: 'testing',
    values: {
      manual: [0.801441, 0.999574, 0.990343, -1.00007, 1.2563, 1.32414, -0.719889, 0.9319, 0.99, 1.14784, 1.06612],
      chantest: [0.866951, 0.996498, 0.990098, -1.00003, 1.24055, 1.30517, -0.745638, 1.04932, 1.01, 1.06063, 1.02135],
      nanion: [0.863691, 1.00019, 0.998516, -1.00001, 1.23424, 1.30086, -0.744073, 1.05242, 1.015, 1.06063, 1.01997],
    },
  },
  {
    id: 'ibutilide',
    name: 'Ibutilide',
    type: 'Antiarrhythmic',
    risk: 'high',
    set: 'testing',
    values: {
      manual: [0.128071, 1.00043, 1.04064, -1.00012, 2.08193, 2.44052, -0.191555, 0.975699, 0.985, 1.32558, 1.34539],
      chantest: [0.328534, 0.992545, 1.02106, -1.00019, 1.99475, 2.30345, -0.235329, 1.01951, 0.992, 1.24086, 1.27789],
      nanion: [0.248967, 1.00001, 1.03076, -1.00016, 2.03151, 2.36034, -0.213483, 0.986718, 0.987, 1.3015, 1.31198],
    },
  },
  {
    id: 'vandetanib',
    name: 'Vandetanib',
    type: 'Anticancer (Kinase)',
    risk: 'high',
    set: 'testing',
    values: {
      manual: [0.542521, 1.00009, 0.989316, -1.00012, 1.61765, 1.77241, -0.474209, 0.900083, 0.982, 1.3613, 1.16598],
      chantest: [0.518977, 0.998022, 0.99734, -1.00004, 1.6166, 1.77586, -0.472144, 1.02015, 1, 1.22508, 1.12603],
      nanion: [0.536768, 0.994191, 0.994254, -1.00003, 1.61345, 1.77241, -0.477708, 1.0581, 1.01, 1.16279, 1.10985],
    },
  },
  {
    id: 'astemizole',
    name: 'Astemizole',
    type: 'Antihistamine',
    risk: 'intermediate',
    set: 'testing',
    values: {
      manual: [0.866555, 1.00003, 1.00265, -0.999997, 1.12815, 1.13707, -0.869295, 1.02423, 1.01, 1.03488, 1.01102],
      chantest: [0.867387, 1.0002, 1.00299, -0.999997, 1.1271, 1.13621, -0.868606, 1.0237, 1.01, 1.03488, 1.01136],
      nanion: [0.867399, 1.0002, 1.00299, -0.999997, 1.1271, 1.13621, -0.868612, 1.0237, 1.0075, 1.03488, 1.01136],
    },
  },
  {
    id: 'clarithromycin',
    name: 'Clarithromycin',
    type: 'Antibiotic',
    risk: 'intermediate',
    set: 'testing',
    values: {
      manual: [0.956548, 0.999216, 0.989979, -1.00006, 1.07458, 1.09914, -0.875779, 0.931252, 0.988, 1.06728, 1.03478],
      chantest: [0.925826, 0.999716, 0.999164, -0.99998, 1.08718, 1.11034, -0.876754, 1.02073, 1.01, 1.02076, 1.00585],
      nanion: [0.943818, 0.998172, 0.990147, -1.00004, 1.07983, 1.10517, -0.878324, 0.955418, 0.99225, 1.05399, 1.0272],
    },
  },
  {
    id: 'clozapine',
    name: 'Clozapine',
    type: 'Antipsychotic',
    risk: 'intermediate',
    set: 'testing',
    values: {
      manual: [0.941696, 0.997982, 0.993643, -1.00002, 1.06513, 1.08017, -0.912962, 0.984191, 0.998, 1.03239, 1.01446],
      chantest: [0.957173, 0.99977, 0.998988, -1, 1.05987, 1.07241, -0.919931, 1.01123, 1, 1.01661, 1.00482],
      nanion: [0.939472, 0.999877, 0.998974, -1.00001, 1.06618, 1.07931, -0.912259, 0.997789, 1, 1.02658, 1.01067],
    },
  },
  {
    id: 'domperidone',
    name: 'Domperidone',
    type: 'Anti-Nausea (GERD)',
    risk: 'intermediate',
    set: 'testing',
    values: {
      manual: [0.788263, 1.00104, 0.963394, -1.00042, 1.3708, 1.41379, -0.638627, 0.682129, 0.919, 1.3613, 1.18836],
      chantest: [0.6731, 1.00082, 1.00564, -1.00004, 1.3855, 1.43534, -0.671481, 1.04631, 1.01, 1.12043, 1.04924],
      nanion: [0.641673, 1.00036, 1.00731, -1.00003, 1.39286, 1.44052, -0.670784, 1.05043, 1.01, 1.1196, 1.04924],
    },
  },
  {
    id: 'droperidol',
    name: 'Droperidol',
    type: 'Antiemetic',
    risk: 'intermediate',
    set: 'testing',
    values: {
      manual: [0.856383, 1.00003, 1.00239, -0.999986, 1.14601, 1.16293, -0.838479, 1.02993, 1.01, 1.03821, 1.01205],
      chantest: [0.876561, 1.00005, 1.00149, -0.999996, 1.13971, 1.15776, -0.841512, 1.02829, 1.01, 1.03738, 1.01171],
      nanion: [0.871496, 0.999895, 1.00143, -0.999991, 1.14181, 1.15948, -0.840011, 1.03066, 1.01, 1.03654, 1.01067],
    },
  },
  {
    id: 'pimozide',
    name: 'Pimozide',
    type: 'Antipsychotic',
    risk: 'intermediate',
    set: 'testing',
    values: {
      manual: [0.71007, 0.998369, 0.991524, -1.00013, 1.33403, 1.3681, -0.700292, 0.917213, 0.986, 1.18771, 1.08437],
      chantest: [0.662286, 1.00072, 1.00729, -1.00002, 1.34559, 1.37845, -0.704142, 1.04307, 1.01, 1.10797, 1.04167],
      nanion: [0.659069, 1.00072, 1.00758, -1.00001, 1.34769, 1.38276, -0.701718, 1.04643, 1.01, 1.10714, 1.04098],
    },
  },
  {
    id: 'risperidone',
    name: 'Risperidone',
    type: 'Antipsychotic',
    risk: 'intermediate',
    set: 'testing',
    values: {
      manual: [0.97692, 1.00004, 0.99785, -1.00003, 1.02941, 1.03448, -0.956078, 0.975402, 0.996, 1.02492, 1.0124],
      chantest: [0.96554, 1.00002, 1.00064, -0.999997, 1.03466, 1.03707, -0.954579, 1.00824, 1, 1.00831, 1.00207],
      nanion: [0.964019, 0.999988, 1.00066, -0.999996, 1.03466, 1.03707, -0.954904, 1.00829, 1, 1.00831, 1.00207],
    },
  },
  {
    id: 'loratadine',
    name: 'Loratadine',
    type: 'Antihistamine',
    risk: 'low',
    set: 'testing',
    values: {
      manual: [1.01072, 1.00002, 0.997739, -1.00002, 0.994748, 0.996552, -0.994062, 0.974168, 0.994, 1.01163, 1.00792],
      chantest: [0.999578, 1, 1, -1, 1, 1, -0.998329, 1.00013, 1, 1, 1],
      nanion: [0.999774, 1, 0.999992, -1, 1, 1, -0.998209, 1.00014, 1, 1, 1],
    },
  },
  {
    id: 'metoprolol',
    name: 'Metoprolol',
    type: 'Beta Blocker',
    risk: 'low',
    set: 'testing',
    values: {
      manual: [0.842258, 0.949985, 0.957676, -0.999975, 1.14181, 1.16379, -0.871084, 1.1606, 1.02, 0.937708, 0.964187],
      chantest: [1.03634, 0.996156, 0.987353, -1.00004, 1.07353, 1.10862, -0.878901, 1.02412, 1, 1.0108, 1.00138],
      nanion: [0.943442, 0.997001, 0.990559, -1.00002, 1.09979, 1.13362, -0.855427, 0.992099, 0.9995, 1.0407, 1.01687],
    },
  },
  {
    id: 'nifedipine',
    name: 'Nifedipine',
    type: 'Antihypertensive',
    risk: 'low',
    set: 'testing',
    values: {
      manual: [1.25989, 1.00166, 0.948862, -1.00061, 0.883403, 0.901724, -0.957851, 0.592884, 0.863, 1.06561, 1.09711],
      chantest: [1.18862, 1.00094, 0.965735, -1.00038, 0.921218, 0.932759, -0.986335, 0.713658, 0.916, 1.09718, 1.0823],
      nanion: [1.27458, 1.00185, 0.946735, -1.00065, 0.875, 0.894828, -0.952526, 0.576612, 0.85525, 1.05482, 1.09676],
    },
  },
  {
    id: 'nitrendipine',
    name: 'Nitrendipine',
    type: 'Calcium Channel Blocker',
    risk: 'low',
    set: 'testing',
    values: {
      manual: [1.1314, 0.999007, 0.967313, -1.0003, 0.944328, 0.953448, -0.990868, 0.747199, 0.931, 1.11379, 1.08127],
      chantest: [1.03339, 1.00012, 0.996312, -1.00004, 0.985294, 0.987931, -0.998975, 0.96478, 0.993, 1.01412, 1.00964],
      nanion: [1.10431, 0.998365, 0.972294, -1.00024, 0.955882, 0.962931, -0.994497, 0.789646, 0.94575, 1.09884, 1.06784],
    },
  },
  {
    id: 'tamoxifen',
    name: 'Tamoxifen',
    type: 'Breast Cancer Therapy',
    risk: 'low',
    set: 'testing',
    values: {
      manual: [0.99572, 0.999561, 0.99722, -1.00002, 1.00945, 1.01121, -0.980316, 0.980271, 0.996, 1.01412, 1.00792],
      chantest: [0.985585, 0.999987, 1.00018, -0.999998, 1.01366, 1.01638, -0.97662, 1.00331, 1, 1.00332, 1.00138],
      nanion: [0.985338, 0.99992, 1.00007, -0.999998, 1.01366, 1.01638, -0.976675, 1.00379, 1, 1.00332, 1.00103],
    },
  },
];

