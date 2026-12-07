export const SCHOOL_CATEGORIES = [
  { id: 'animals', name: 'Animals & Wildlife', icon: 'paw', prompt: 'Educational poster of diverse wild animals with labels' },
  { id: 'solar_system', name: 'Solar System & Space', icon: 'orbit', prompt: 'Detailed solar system diagram showing planets orbiting sun for school science project' },
  { id: 'human_body', name: 'Human Anatomy & Body', icon: 'heart-pulse', prompt: 'Clear human heart circulatory system labeled diagram for biology project' },
  { id: 'geography', name: 'Geography & Maps', icon: 'globe', prompt: 'World map showing continents and major oceans in clean vector style' },
  { id: 'science', name: 'Physics & Chemistry', icon: 'flask', prompt: 'Periodic table of elements educational chart with atomic numbers' },
  { id: 'plants', name: 'Plants & Botany', icon: 'sprout', prompt: 'Plant cell structure labeled diagram for class 6 science' },
  { id: 'history', name: 'History & Landmarks', icon: 'landmark', prompt: 'Historical Taj Mahal India landmark poster, architectural illustration style' },
  { id: 'math', name: 'Mathematics & Geometry', icon: 'calculator', prompt: 'Geometric shapes formulas and angles chart' },
] as const;

export const DEFAULT_FILE_LIMITS = {
  maxFileSize: 52428800, // 50MB
  maxBatchFiles: 35,
  maxCopies: 100,
  maxPagesPerJob: 1000,
  allowedMimeTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/webp',
  ],
};

export const DEMO_CREDENTIALS = {
  userPhone: '9876543210',
  adminPhone: '9999999999',
  defaultOtp: '123456',
};
