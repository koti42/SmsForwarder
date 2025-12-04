import AsyncStorage from '@react-native-async-storage/async-storage';
import { ForwardLog, ForwardRule, PermissionState, ErrorLog } from '../types';

const RULES_KEY = '@sms-forwarder/rules';
const LOGS_KEY = '@sms-forwarder/logs';
const SERVICE_KEY = '@sms-forwarder/service-state';
const PERMISSIONS_KEY = '@sms-forwarder/permissions';
const ERROR_LOGS_KEY = '@sms-forwarder/error-logs';

export const loadRules = async (): Promise<ForwardRule[]> => {
  try {
    const stored = await AsyncStorage.getItem(RULES_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('loadRules hatası:', error);
    return [];
  }
};

export const persistRules = async (rules: ForwardRule[]) => {
  try {
    await AsyncStorage.setItem(RULES_KEY, JSON.stringify(rules));
  } catch (error) {
    console.error('persistRules hatası:', error);
  }
};

export const loadLogs = async (): Promise<ForwardLog[]> => {
  try {
    const stored = await AsyncStorage.getItem(LOGS_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('loadLogs hatası:', error);
    return [];
  }
};

export const persistLogs = async (logs: ForwardLog[]) => {
  try {
    await AsyncStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch (error) {
    console.error('persistLogs hatası:', error);
  }
};

export const loadServiceState = async (): Promise<boolean> => {
  try {
    const stored = await AsyncStorage.getItem(SERVICE_KEY);
    if (!stored) return true;
    const parsed = JSON.parse(stored);
    return typeof parsed === 'boolean' ? parsed : true;
  } catch (error) {
    console.error('loadServiceState hatası:', error);
    return true;
  }
};

export const persistServiceState = async (state: boolean) => {
  try {
    await AsyncStorage.setItem(SERVICE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('persistServiceState hatası:', error);
  }
};

export const loadPermissions = async (): Promise<PermissionState> => {
  try {
    const stored = await AsyncStorage.getItem(PERMISSIONS_KEY);
    if (!stored) return { readSms: false, receiveSms: false, sendSms: false };
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === 'object' ? parsed : { readSms: false, receiveSms: false, sendSms: false };
  } catch (error) {
    console.error('loadPermissions hatası:', error);
    return { readSms: false, receiveSms: false, sendSms: false };
  }
};

export const persistPermissions = async (permissions: PermissionState) => {
  try {
    await AsyncStorage.setItem(PERMISSIONS_KEY, JSON.stringify(permissions));
  } catch (error) {
    console.error('persistPermissions hatası:', error);
  }
};

export const loadErrorLogs = async (): Promise<ErrorLog[]> => {
  try {
    const stored = await AsyncStorage.getItem(ERROR_LOGS_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('loadErrorLogs hatası:', error);
    return [];
  }
};

export const persistErrorLogs = async (logs: ErrorLog[]) => {
  try {
    const limited = logs.slice(0, 100);
    await AsyncStorage.setItem(ERROR_LOGS_KEY, JSON.stringify(limited));
  } catch (error) {
    console.error('persistErrorLogs hatası:', error);
  }
};

let isLogging = false;
export const appendErrorLog = async (log: Omit<ErrorLog, 'id'>) => {
  if (isLogging) {
    console.warn('appendErrorLog zaten çalışıyor, atlanıyor');
    return;
  }

  try {
    isLogging = true;
    const existing = await loadErrorLogs();
    const newLog: ErrorLog = {
      ...log,
      id: Date.now().toString(36) + Math.random().toString(36).substring(2),
      timestamp: log.timestamp || new Date().toISOString(),
      source: log.source || 'Unknown',
    };
    const updated = [newLog, ...existing].slice(0, 100);
    await persistErrorLogs(updated);
  } catch (error) {
    console.error('appendErrorLog hatası:', error);
  } finally {
    isLogging = false;
  }
};

