import type {
  Analysis,
  AnalysisQuota,
  AppNotification,
  AuthResult,
  Category,
  NotificationPreferences,
  PaymentRequest,
  Product,
  Subscription,
  TrendRange,
  TrendSeries,
  TrendingProduct,
  User,
} from './types';

export interface CreatePaymentInput {
  planCode: string;
}

export interface UploadProofInput {
  paymentId: string;
  fileUri: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  note?: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CapitalInput {
  capitalBand: string;
  businessMode?: string;
  timeCommitment?: string;
  experience?: string;
}

export interface RatingInput {
  rating: number;
  comment?: string;
}

export interface TrendPreneurService {
  // Public
  getCategories(signal?: AbortSignal): Promise<Category[]>;
  getTrendingProducts(category?: string, limit?: number, signal?: AbortSignal): Promise<TrendingProduct[]>;
  searchProducts(q: string, category?: string, signal?: AbortSignal): Promise<Product[]>;
  suggestProducts(q: string, signal?: AbortSignal): Promise<Product[]>;
  getProduct(slug: string, signal?: AbortSignal): Promise<Product>;
  getTrend(slug: string, range: TrendRange, signal?: AbortSignal): Promise<TrendSeries>;
  submitProductSuggestion(name: string): Promise<void>;

  // Auth
  register(input: RegisterInput): Promise<{ needsVerification: true; email: string }>;
  verifyEmail(email: string, code: string): Promise<AuthResult>;
  resendVerification(email: string): Promise<void>;
  login(input: LoginInput): Promise<AuthResult>;
  refreshTokens(refreshToken: string): Promise<AuthResult>;
  logout(): Promise<void>;
  forgotPassword(email: string): Promise<void>;

  // Account
  getMe(signal?: AbortSignal): Promise<User>;
  updateCapital(input: CapitalInput): Promise<User>;
  deleteAccount(): Promise<void>;
  getNotifications(signal?: AbortSignal): Promise<AppNotification[]>;
  markNotificationRead(id: string): Promise<void>;

  // Push & Device Notifications
  // [REQUIREMENT: Task 01 - Send Token to Server]
  registerDevice(input: {
    pushToken: string;
    tokenType: 'expo' | 'simulated';
    platform: 'ios' | 'android';
  }): Promise<void>;
  unregisterDevice(pushToken: string): Promise<void>;
  getNotificationPreferences(signal?: AbortSignal): Promise<NotificationPreferences>;
  updateNotificationPreferences(p: Partial<NotificationPreferences>): Promise<NotificationPreferences>;

  // Subscription
  getSubscription(signal?: AbortSignal): Promise<Subscription>;
  getAiQuota(signal?: AbortSignal): Promise<AnalysisQuota>;

  // Payments
  createPayment(input: CreatePaymentInput): Promise<PaymentRequest>;
  getActivePayment(signal?: AbortSignal): Promise<PaymentRequest | null>;
  getPayments(signal?: AbortSignal): Promise<PaymentRequest[]>;
  getPayment(id: string, signal?: AbortSignal): Promise<PaymentRequest>;
  uploadProof(input: UploadProofInput): Promise<PaymentRequest>;
  cancelPayment(id: string): Promise<void>;

  // Dev admin (mock mode)
  devApprovePayment(id: string): Promise<PaymentRequest>;
  devRejectPayment(id: string, reasonCode: string, reasonText?: string): Promise<PaymentRequest>;

  // Analyses
  createAnalysis(productSlug: string): Promise<{
    id: string;
    status: string;
    pollAfterMs: number;
    quotaRemaining: number;
    quotaResetAt: string;
  }>;
  getAnalysis(id: string, signal?: AbortSignal): Promise<Analysis>;
  getAnalyses(signal?: AbortSignal): Promise<Analysis[]>;
  deleteAnalysis(id: string): Promise<void>;
  rateAnalysis(id: string, input: RatingInput): Promise<Analysis>;
}
