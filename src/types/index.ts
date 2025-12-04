export type ForwardRule = {
  id: string;
  label: string;
  senderPattern: string;
  forwardTo: string[];
  keywords?: string[];
  excludeKeywords?: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ForwardLogStatus = 'success' | 'skipped' | 'failed';

export type ForwardLog = {
  id: string;
  ruleId?: string;
  sender: string;
  body: string;
  forwardedTo: string[];
  timestamp: string;
  status: ForwardLogStatus;
  note?: string;
};

export type PermissionState = {
  receiveSms: boolean;
  sendSms: boolean;
  readSms: boolean;
};

export type ErrorLog = {
  id: string;
  message: string;
  stack?: string;
  timestamp: string;
  source: string;
};

export type ForwarderState = {
  isLoading: boolean;
  serviceActive: boolean;
  permissions: PermissionState;
  rules: ForwardRule[];
  logs: ForwardLog[];
  errorLogs: ErrorLog[];
};

