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
 * Tiap obat punya 2.000 sampel simulasi per sumber data (perkiraan populasi dari sedikit data
 * eksperimen). Yang disimpan di sini satu sampel nyata per sumber: sampel yang ke-11 biomarkernya
 * paling dekat dengan rata-rata (mean) 2.000 sampel itu (jarak dinormalisasi per biomarker).
 * Baris berisi #VALUE! di dataset dilewati. Nilai = rasio terhadap sel tanpa obat.
 * Dibuat dari *_training_scaled_rev.csv & *_testing_scaled_rev.csv (manual, chantest, nanion).
 * Sumber data in vitro: Manual = Li et al., 2019 (doi:10.1002/cpt.1184); ChanTest & Nanion = Han et al., 2020
 * (doi:10.1016/j.vascn.2020.106890); 2.000 sampel = MCMC dari Chang et al., 2017 (doi:10.3389/fphys.2017.00917).
 * Label risiko CiPA sengaja tidak disimpan/ditampilkan di sini.
 */
export type DataSource = 'manual' | 'chantest' | 'nanion';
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
    set: 'training',
    values: {
      manual: [0.643801, 0.99871, 1.00021, -1.0001, 1.40966, 1.46121, -0.6588, 0.95989, 0.996, 1.19435, 1.08574],
      chantest: [0.673124, 1.00097, 1.00549, -1.00005, 1.39496, 1.44828, -0.669723, 1.03728, 1.01, 1.13123, 1.05544],
      nanion: [0.711007, 0.998931, 1.00238, -1.00006, 1.38445, 1.43793, -0.676525, 1.05335, 1.01, 1.10963, 1.04752],
    },
  },
  {
    id: 'dofetilide',
    name: 'Dofetilide',
    type: 'Antiarrhythmic',
    set: 'training',
    values: {
      manual: [0.725871, 0.998274, 1.00279, -1.00001, 1.28361, 1.30862, -0.753006, 1.04568, 1.01, 1.0789, 1.02996],
      chantest: [0.718497, 1.00057, 1.00652, -1.00001, 1.28466, 1.31034, -0.748076, 1.04027, 1.01, 1.08638, 1.03237],
      nanion: [0.717402, 1.00058, 1.0066, -1.00001, 1.28571, 1.31121, -0.748386, 1.04037, 1.01, 1.08638, 1.03237],
    },
  },
  {
    id: 'quinidine',
    name: 'Quinidine',
    type: 'Antiarrhythmic',
    set: 'training',
    values: {
      manual: [0.527621, 0.89658, 0.931413, -1.0004, 2.00945, 2.24052, -0.264385, 0.987935, 0.97, 1.22259, 1.23244],
      chantest: [0.768372, 0.938668, 0.947082, -1.00031, 1.8666, 2.12931, -0.292677, 1.19416, 1.01, 1.00083, 1.14118],
      nanion: [0.584067, 0.959095, 0.96961, -1.00022, 1.94328, 2.25172, -0.236902, 1.15243, 1.0025, 1.05897, 1.20213],
    },
  },
  {
    id: 'sotalol',
    name: 'Sotalol',
    type: 'Antiarrhythmic',
    set: 'training',
    values: {
      manual: [0.805204, 0.999639, 1.00069, -0.999978, 1.21008, 1.25345, -0.775259, 1.03492, 1.01, 1.06146, 1.02135],
      chantest: [0.798563, 0.999424, 1.00148, -0.999971, 1.21008, 1.25345, -0.778773, 1.04737, 1.01, 1.05399, 1.01722],
      nanion: [0.799301, 0.999636, 1.00182, -0.999968, 1.21008, 1.25517, -0.776593, 1.04835, 1.015, 1.05399, 1.01687],
    },
  },
  {
    id: 'chlorpromazine',
    name: 'Chlorpromazine',
    type: 'Antipsychotic',
    set: 'training',
    values: {
      manual: [0.950483, 0.999949, 0.998094, -1.00001, 1.07038, 1.08621, -0.90559, 0.995749, 1, 1.02824, 1.01171],
      chantest: [0.952578, 0.999526, 0.998354, -1, 1.06828, 1.08448, -0.906875, 1.01385, 1, 1.01744, 1.00482],
      nanion: [0.984309, 0.998714, 0.994223, -1.00003, 1.05882, 1.07586, -0.911778, 0.999055, 1, 1.02243, 1.00861],
    },
  },
  {
    id: 'cisapride',
    name: 'Cisapride',
    type: 'Prokinetic',
    set: 'training',
    values: {
      manual: [0.866262, 0.999455, 1.00139, -0.999989, 1.1313, 1.14655, -0.855296, 1.02961, 1.01, 1.03322, 1.00964],
      chantest: [0.868367, 0.99985, 1.00208, -0.999991, 1.1313, 1.14569, -0.858373, 1.02803, 1.01, 1.03405, 1.01033],
      nanion: [0.868285, 0.999998, 1.00239, -0.99999, 1.13025, 1.14483, -0.85698, 1.02729, 1.0075, 1.03405, 1.01033],
    },
  },
  {
    id: 'ondansetron',
    name: 'Ondansetron',
    type: 'Antiemetic',
    set: 'training',
    values: {
      manual: [0.893425, 0.999049, 0.995339, -1.00001, 1.1334, 1.16983, -0.830101, 0.997514, 1, 1.05233, 1.02101],
      chantest: [0.888709, 0.999272, 0.997325, -0.999995, 1.1355, 1.16983, -0.833442, 1.01416, 1.01, 1.04236, 1.0155],
      nanion: [0.899213, 0.998547, 0.997222, -0.999978, 1.13025, 1.16379, -0.838581, 1.0422, 1.01, 1.02409, 1.00517],
    },
  },
  {
    id: 'terfenadine',
    name: 'Terfenadine',
    type: 'Antihistamine',
    set: 'training',
    values: {
      manual: [0.867781, 1.00013, 0.998114, -1.00005, 1.14811, 1.16121, -0.840781, 0.971624, 0.997, 1.07309, 1.03202],
      chantest: [0.887594, 1.00042, 1.00173, -1.00002, 1.14286, 1.15603, -0.850583, 1.02475, 1.01, 1.03987, 1.01309],
      nanion: [0.861352, 1.00028, 1.00265, -1.00001, 1.15021, 1.16207, -0.847873, 1.02686, 1.0075, 1.04153, 1.01377],
    },
  },
  {
    id: 'diltiazem',
    name: 'Diltiazem',
    type: 'Calcium Channel Blocker',
    set: 'training',
    values: {
      manual: [1.32108, 1.00164, 0.940272, -1.00075, 0.861345, 0.889655, -0.930056, 0.544865, 0.839, 1.03488, 1.09814],
      chantest: [1.04237, 0.999498, 0.996277, -1.00002, 0.993697, 1, -0.989764, 0.996485, 0.998, 1, 1.00034],
      nanion: [1.05143, 1.00017, 0.993085, -1.00007, 0.989496, 0.996552, -0.982465, 0.938086, 0.986, 1.03073, 1.01963],
    },
  },
  {
    id: 'mexiletine',
    name: 'Mexiletine',
    type: 'Antiarrhythmic',
    set: 'training',
    values: {
      manual: [1.25272, 0.969068, 0.935728, -1.00032, 1.02521, 1.06724, -0.902087, 0.892913, 0.967, 1.0515, 1.03444],
      chantest: [1.33292, 0.986154, 0.952499, -1.00025, 1.00315, 1.04569, -0.930829, 0.987838, 0.992, 0.995847, 1],
      nanion: [1.18962, 0.980953, 0.95672, -1.00012, 1.05987, 1.09741, -0.900139, 1.08914, 1.01, 0.960963, 0.975895],
    },
  },
  {
    id: 'ranolazine',
    name: 'Ranolazine',
    type: 'Antianginal',
    set: 'training',
    values: {
      manual: [1.0637, 0.998583, 0.988194, -1.00007, 1.14706, 1.20603, -0.794668, 1.05284, 1.01, 1.02326, 1.00344],
      chantest: [1.09893, 0.993245, 0.976508, -1.00009, 1.13655, 1.19224, -0.809135, 1.06826, 1.01, 1.00748, 0.995868],
      nanion: [1.05064, 0.996428, 0.984375, -1.00006, 1.14811, 1.20948, -0.798991, 1.0579, 1.0125, 1.01827, 1.00172],
    },
  },
  {
    id: 'verapamil',
    name: 'Verapamil',
    type: 'Calcium Channel Blocker',
    set: 'training',
    values: {
      manual: [1.06467, 1.00084, 0.957364, -1.00046, 1.08088, 1.10948, -0.795293, 0.660342, 0.9, 1.1902, 1.12879],
      chantest: [1.02086, 1.00051, 0.983918, -1.00018, 1.09559, 1.12069, -0.83945, 0.870583, 0.973, 1.11296, 1.05992],
      nanion: [1.09557, 0.999135, 0.954445, -1.00044, 1.07143, 1.10086, -0.807609, 0.684032, 0.9095, 1.18688, 1.12156],
    },
  },
  {
    id: 'azimilide',
    name: 'Azimilide',
    type: 'Antiarrhythmic',
    set: 'testing',
    values: {
      manual: [0.679172, 0.999567, 0.998878, -1.00002, 1.37395, 1.4569, -0.659215, 1.01195, 1.01, 1.14452, 1.06129],
      chantest: [0.661579, 1.0001, 1.00413, -0.999982, 1.3792, 1.46121, -0.661855, 1.06051, 1.02, 1.1088, 1.0458],
      nanion: [0.652401, 0.998819, 1.00198, -0.999976, 1.38445, 1.46638, -0.660743, 1.06751, 1.02, 1.10465, 1.04442],
    },
  },
  {
    id: 'disopyramide',
    name: 'Disopyramide',
    type: 'Antiarrhythmic',
    set: 'testing',
    values: {
      manual: [0.801441, 0.999574, 0.990343, -1.00007, 1.2563, 1.32414, -0.719889, 0.9319, 0.99, 1.14784, 1.06612],
      chantest: [0.861628, 0.995299, 0.988449, -1.00002, 1.22899, 1.29397, -0.751682, 1.04342, 1.01, 1.05897, 1.02066],
      nanion: [0.857063, 1.00012, 0.998905, -1, 1.23529, 1.30259, -0.743723, 1.05209, 1.015, 1.0598, 1.01997],
    },
  },
  {
    id: 'ibutilide',
    name: 'Ibutilide',
    type: 'Antiarrhythmic',
    set: 'testing',
    values: {
      manual: [0.0601462, 0.999608, 1.04331, -1.00011, 2.17437, 2.67586, -0.127808, 0.960898, 0.975, 1.34801, 1.4332],
      chantest: [0.257798, 0.989345, 1.02401, -1.00018, 2.08193, 2.47931, -0.177698, 1.01229, 0.985, 1.24834, 1.33815],
      nanion: [0.174112, 0.999569, 1.03474, -1.00015, 2.12605, 2.55776, -0.153222, 0.969738, 0.979, 1.32973, 1.38533],
    },
  },
  {
    id: 'vandetanib',
    name: 'Vandetanib',
    type: 'Anticancer (Kinase)',
    set: 'testing',
    values: {
      manual: [0.54147, 0.999519, 0.988457, -1.00013, 1.62605, 1.77759, -0.471721, 0.901522, 0.982, 1.36711, 1.16839],
      chantest: [0.513024, 0.997949, 0.997035, -1.00004, 1.6229, 1.78276, -0.471287, 1.01764, 1, 1.2309, 1.12775],
      nanion: [0.536768, 0.994191, 0.994254, -1.00003, 1.61345, 1.77241, -0.477708, 1.0581, 1.01, 1.16279, 1.10985],
    },
  },
  {
    id: 'astemizole',
    name: 'Astemizole',
    type: 'Antihistamine',
    set: 'testing',
    values: {
      manual: [0.866214, 0.999916, 1.00243, -0.999998, 1.1292, 1.13793, -0.868188, 1.02475, 1.01, 1.03488, 1.01102],
      chantest: [0.866072, 1.0002, 1.00302, -0.999997, 1.1292, 1.13793, -0.868, 1.02387, 1.01, 1.03571, 1.01136],
      nanion: [0.866089, 1.0002, 1.00302, -0.999997, 1.1292, 1.13793, -0.868011, 1.0239, 1.0075, 1.03571, 1.01136],
    },
  },
  {
    id: 'clarithromycin',
    name: 'Clarithromycin',
    type: 'Antibiotic',
    set: 'testing',
    values: {
      manual: [0.95644, 0.999111, 0.989766, -1.00006, 1.07353, 1.09914, -0.87725, 0.930909, 0.988, 1.06894, 1.03478],
      chantest: [0.92227, 0.999505, 0.998682, -0.999982, 1.08613, 1.10862, -0.882686, 1.01629, 1.01, 1.02243, 1.00689],
      nanion: [0.939891, 0.997823, 0.990286, -1.00004, 1.08088, 1.10259, -0.882051, 0.962145, 0.994, 1.0515, 1.02445],
    },
  },
  {
    id: 'clozapine',
    name: 'Clozapine',
    type: 'Antipsychotic',
    set: 'testing',
    values: {
      manual: [0.94209, 0.997695, 0.993154, -1.00002, 1.06618, 1.07672, -0.914158, 0.984534, 0.998, 1.03239, 1.01446],
      chantest: [0.955534, 0.999845, 0.99895, -1.00001, 1.06197, 1.075, -0.917428, 1.00821, 1, 1.01827, 1.0062],
      nanion: [0.938543, 0.999757, 0.998774, -1.00001, 1.06723, 1.07931, -0.912177, 0.998141, 1, 1.02658, 1.01067],
    },
  },
  {
    id: 'domperidone',
    name: 'Domperidone',
    type: 'Anti-Nausea (GERD)',
    set: 'testing',
    values: {
      manual: [0.783003, 1.00095, 0.963264, -1.00042, 1.37605, 1.41897, -0.638594, 0.682928, 0.919, 1.36379, 1.18905],
      chantest: [0.673226, 1.00097, 1.00589, -1.00004, 1.38655, 1.43707, -0.670583, 1.04694, 1.01, 1.12126, 1.04924],
      nanion: [0.637802, 1.00022, 1.0071, -1.00003, 1.39601, 1.44914, -0.666547, 1.04977, 1.01, 1.12209, 1.05062],
    },
  },
  {
    id: 'droperidol',
    name: 'Droperidol',
    type: 'Antiemetic',
    set: 'testing',
    values: {
      manual: [0.854269, 1.00003, 1.00239, -0.999986, 1.14706, 1.16552, -0.837538, 1.03005, 1.01, 1.03987, 1.01205],
      chantest: [0.874134, 0.999981, 1.00131, -0.999997, 1.14286, 1.15948, -0.8387, 1.0277, 1.01, 1.03821, 1.01205],
      nanion: [0.871496, 0.999895, 1.00143, -0.999991, 1.14181, 1.15948, -0.840011, 1.03066, 1.01, 1.03654, 1.01067],
    },
  },
  {
    id: 'pimozide',
    name: 'Pimozide',
    type: 'Antipsychotic',
    set: 'testing',
    values: {
      manual: [0.71007, 0.998369, 0.991524, -1.00013, 1.33403, 1.3681, -0.700292, 0.917213, 0.986, 1.18771, 1.08437],
      chantest: [0.662813, 1.00072, 1.00735, -1.00002, 1.34454, 1.37931, -0.70365, 1.04227, 1.01, 1.1088, 1.04236],
      nanion: [0.661931, 1.00072, 1.00764, -1.00001, 1.34559, 1.38017, -0.70278, 1.04603, 1.01, 1.10631, 1.04098],
    },
  },
  {
    id: 'risperidone',
    name: 'Risperidone',
    type: 'Antipsychotic',
    set: 'testing',
    values: {
      manual: [0.973617, 0.999891, 0.99763, -1.00003, 1.03151, 1.03793, -0.953755, 0.976004, 0.996, 1.02492, 1.01274],
      chantest: [0.962128, 1.00002, 1.00077, -0.999996, 1.03571, 1.03879, -0.952894, 1.00839, 1, 1.00831, 1.00241],
      nanion: [0.960784, 0.999995, 1.00076, -0.999996, 1.03676, 1.04052, -0.951937, 1.00878, 1, 1.00831, 1.00275],
    },
  },
  {
    id: 'loratadine',
    name: 'Loratadine',
    type: 'Antihistamine',
    set: 'testing',
    values: {
      manual: [1.01076, 0.999956, 0.997592, -1.00002, 0.994748, 0.996552, -0.993929, 0.974222, 0.994, 1.01163, 1.00792],
      chantest: [0.999624, 1, 0.999994, -1, 1, 1, -0.997933, 1.0001, 1, 1, 1],
      nanion: [1.00172, 1.00001, 0.999928, -1, 1, 1, -0.997725, 0.999904, 1, 1, 1],
    },
  },
  {
    id: 'metoprolol',
    name: 'Metoprolol',
    type: 'Beta Blocker',
    set: 'testing',
    values: {
      manual: [0.842258, 0.949985, 0.957676, -0.999975, 1.14181, 1.16379, -0.871084, 1.1606, 1.02, 0.937708, 0.964187],
      chantest: [1.03741, 0.995761, 0.986032, -1.00005, 1.06933, 1.10086, -0.881567, 1.01675, 1, 1.01163, 1.00275],
      nanion: [0.948973, 0.997083, 0.990156, -1.00003, 1.09664, 1.13017, -0.860498, 0.987083, 0.999, 1.04153, 1.01825],
    },
  },
  {
    id: 'nifedipine',
    name: 'Nifedipine',
    type: 'Antihypertensive',
    set: 'testing',
    values: {
      manual: [1.25909, 1.00165, 0.949043, -1.00061, 0.883403, 0.900862, -0.957194, 0.593448, 0.863, 1.06561, 1.09711],
      chantest: [1.19408, 1.00097, 0.966036, -1.00038, 0.921218, 0.931897, -0.989055, 0.717314, 0.916, 1.09551, 1.08127],
      nanion: [1.27467, 1.00186, 0.946791, -1.00065, 0.875, 0.89569, -0.953012, 0.576527, 0.855, 1.05482, 1.09711],
    },
  },
  {
    id: 'nitrendipine',
    name: 'Nitrendipine',
    type: 'Calcium Channel Blocker',
    set: 'testing',
    values: {
      manual: [1.13069, 0.998785, 0.966915, -1.0003, 0.944328, 0.953448, -0.990381, 0.74919, 0.931, 1.10963, 1.07989],
      chantest: [1.03569, 1.00011, 0.995832, -1.00005, 0.985294, 0.987931, -0.998757, 0.960003, 0.992, 1.01744, 1.01171],
      nanion: [1.10431, 0.998365, 0.972294, -1.00024, 0.955882, 0.962931, -0.994497, 0.789646, 0.94575, 1.09884, 1.06784],
    },
  },
  {
    id: 'tamoxifen',
    name: 'Tamoxifen',
    type: 'Breast Cancer Therapy',
    set: 'testing',
    values: {
      manual: [0.990036, 0.998996, 0.996026, -1.00002, 1.01366, 1.01724, -0.975664, 0.980317, 0.996, 1.01412, 1.00826],
      chantest: [0.981866, 0.99998, 1.00023, -0.999997, 1.01681, 1.01983, -0.971999, 1.00415, 1, 1.00415, 1.00138],
      nanion: [0.982546, 0.999905, 1.00007, -0.999997, 1.01681, 1.01983, -0.973311, 1.00473, 1, 1.00332, 1.00103],
    },
  },
];

