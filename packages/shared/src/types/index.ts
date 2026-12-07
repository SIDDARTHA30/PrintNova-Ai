export type UserRole = 'USER' | 'ADMIN' | 'SUPER_ADMIN';

export type PrintColorMode = 'BW' | 'COLOUR';
export type PrintOrientation = 'PORTRAIT' | 'LANDSCAPE';
export type PaperSize = 'A4' | 'A3' | 'LETTER' | 'LEGAL';

export type PrintJobStatus =
  | 'CREATED'
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PRINT_AUTHORIZED'
  | 'PRINTING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'DELETED';

export type KioskStatus =
  | 'AVAILABLE'
  | 'CONNECTING'
  | 'USER_SESSION'
  | 'CONFIGURING'
  | 'PAYMENT_PENDING'
  | 'PRINT_AUTHORIZED'
  | 'PRINTING'
  | 'SCANNING'
  | 'COMPLETED'
  | 'CLEANUP'
  | 'ERROR'
  | 'MAINTENANCE'
  | 'OFFLINE'
  | 'EXPIRED'
  | 'CANCELLED';

export type ConnectionMethod = 'MOBILE_QR' | 'WEB_SESSION_CODE' | 'PHYSICAL_KIOSK';

export type PaymentStatus =
  | 'CREATED'
  | 'PENDING'
  | 'SUCCESS'
  | 'FAILED'
  | 'REFUNDED';

export type AiGenerationStatus =
  | 'REQUESTED'
  | 'MODERATION'
  | 'GENERATING'
  | 'GENERATED'
  | 'FAILED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'DELETED';

export interface UserDTO {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface KioskSessionDTO {
  id: string;
  kioskId: string;
  kioskCode: string;
  kioskName: string;
  branchName: string;
  city: string;
  userId?: string;
  sessionToken: string;
  sessionCode: string;
  nonce: string;
  connectionMethod?: ConnectionMethod;
  qrPayload: string;
  status: KioskStatus;
  lastActivityAt: string;
  expiresAt: string;
  createdAt: string;
}

export interface KioskDTO {
  id: string;
  code: string;
  name: string;
  branchId: string;
  branchName?: string;
  city: string;
  status: KioskStatus;
  printerStatus: 'READY' | 'WARMING_UP' | 'PAPER_JAM' | 'LOW_PAPER' | 'ERROR' | 'OFFLINE';
  scannerStatus: 'READY' | 'BUSY' | 'ERROR' | 'OFFLINE';
  paperLevelPercent: number;
  inkLevelPercent: number;
  lastHeartbeat: string;
  activeSession?: KioskSessionDTO;
}

export interface BranchDTO {
  id: string;
  name: string;
  city: string;
  address: string;
  pincode: string;
  activeKiosksCount?: number;
}

export interface FileItemDTO {
  id: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  pageCount: number;
  isDeleted: boolean;
  createdAt: string;
}

export interface ScanPageDTO {
  id: string;
  scanJobId: string;
  pageNumber: number;
  mimeType: string;
  previewUrl: string;
  rotation: number;
  createdAt: string;
}

export interface ScanJobDTO {
  id: string;
  kioskSessionId: string;
  userId: string;
  kioskId: string;
  status: 'SCANNING' | 'PREVIEW' | 'COMPLETED' | 'DISCARDED';
  totalPages: number;
  pages: ScanPageDTO[];
  createdAt: string;
}

export interface PrintJobItemDTO {
  id: string;
  fileId?: string;
  fileName: string;
  pageCount: number;
  copies: number;
  colorMode: PrintColorMode;
  isDuplex: boolean;
  paperSize: PaperSize;
  orientation: PrintOrientation;
  pageRange?: string;
  subtotal: number;
}

export interface PrintJobDTO {
  id: string;
  jobCode: string;
  userId: string;
  kioskId: string;
  kioskSessionId?: string;
  kioskCode?: string;
  kioskName?: string;
  pickupPin?: string;
  printAuthorizationToken?: string;
  status: PrintJobStatus;
  totalFiles: number;
  totalSourcePages: number;
  totalPrintedPages: number;
  amount: number;
  discountAmount: number;
  finalAmount: number;
  appliedOfferCode?: string;
  items: PrintJobItemDTO[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface PromptCoachAnalysis {
  score: number; // 0 to 100
  elements: {
    subject: boolean;
    action: boolean;
    environment: boolean;
    style: boolean;
    details: boolean;
  };
  improvedPrompt: string;
  explanation: string;
  suggestions: string[];
}

export interface AiGenerationDTO {
  id: string;
  userId: string;
  prompt: string;
  improvedPrompt?: string;
  qualityScore?: number;
  schoolCategory?: string;
  schoolMode: boolean;
  aspectRatio: string;
  requestedCount: number;
  status: AiGenerationStatus;
  images: {
    id: string;
    imageUrl: string;
    selected: boolean;
  }[];
  createdAt: string;
}

export interface OfferDTO {
  id: string;
  code: string;
  name: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FLAT';
  discountValue: number;
  minAmount: number;
  maxDiscount?: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface PricingRuleDTO {
  id: string;
  colorMode: PrintColorMode;
  paperSize: PaperSize;
  basePricePerPage: number;
  duplexDiscountPercent: number;
  tier1Limit: number;
  tier1Price: number;
  tier2Limit: number;
  tier2Price: number;
  tier3Price: number;
}

export interface AdminAnalyticsDTO {
  today: {
    totalUsers: number;
    totalPrintJobs: number;
    totalPrintedPages: number;
    bwPages: number;
    colourPages: number;
    totalRevenue: number;
    aiGenerationsCount: number;
    activeKiosks: number;
    totalKiosks: number;
    failedJobsCount: number;
  };
  dailyTrend: { date: string; revenue: number; jobs: number; pages: number }[];
  kioskPerformance: { kioskCode: string; branchName: string; pagesToday: number; revenueToday: number; status: string }[];
  paperColorDistribution: { bw: number; colour: number };
}
