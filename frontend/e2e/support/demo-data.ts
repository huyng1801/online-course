export const demoAccounts = {
  learnerFresh: {
    email: 'learner@onlinecourse.local',
    password: 'Password@123',
  },
  learnerCompleted: {
    email: 'learner.completed@onlinecourse.local',
    password: 'Password@123',
  },
  learnerActive: {
    email: 'learner.active@onlinecourse.local',
    password: 'Password@123',
  },
  learnerPro: {
    email: 'learner.pro@onlinecourse.local',
    password: 'Password@123',
  },
  teacher: {
    email: 'teacher@onlinecourse.local',
    password: 'Password@123',
  },
  teacher2: {
    email: 'teacher2@onlinecourse.local',
    password: 'Password@123',
  },
  admin: {
    email: 'admin@onlinecourse.local',
    password: 'Password@123',
  },
} as const;

export const demoCourses = {
  freeFlow: 'intro-to-blockchain',
  paidAnalytics: 'smart-contract-security-masterclass',
  proTier: 'defi-risk-management',
  moderationDraft: 'enterprise-blockchain-governance',
  teacherDraft: 'wallet-security-operations',
} as const;

/** Mã chứng chỉ cố định từ prisma/seed.ts */
export const seededCertificates = {
  standardCode: 'CERT-NFT-STANDARD-001',
  employerCode: 'CERT-NFT-EMPLOYER-001',
  proCode: 'CERT-NFT-PRO-001',
} as const;
