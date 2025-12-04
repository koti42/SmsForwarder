import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

type IncomingSmsEvent = {
  sender: string;
  body: string;
  timestamp: number;
};

type SmsItem = {
  id: number;
  sender: string;
  body: string;
  timestamp: number;
};

type SmsForwarderModuleType = {
  sendSms(phoneNumber: string, message: string): Promise<void>;
  getAllSms(): Promise<SmsItem[]>;
  startForegroundService(): Promise<void>;
  stopForegroundService(): Promise<void>;
};

const LINKING_ERROR =
  `SmsForwarder native modülü bulunamadı. React Native derlemesini` +
  ` tekrar çalıştırdığınızdan ve (Android için) gradle senkronunu tamamladığınızdan emin olun.`;

const SmsForwarderModule = Platform.OS === 'android' 
  ? (NativeModules.SmsForwarder as SmsForwarderModuleType | undefined)
  : undefined;

export const smsEmitter = SmsForwarderModule
  ? new NativeEventEmitter(NativeModules.SmsForwarder)
  : new NativeEventEmitter();

export const sendNativeSms = (phoneNumber: string, message: string) => {
  if (!SmsForwarderModule) {
    return Promise.reject(new Error(LINKING_ERROR));
  }
  return SmsForwarderModule.sendSms(phoneNumber, message);
};

export const getAllSms = (): Promise<SmsItem[]> => {
  if (!SmsForwarderModule) {
    return Promise.reject(new Error(LINKING_ERROR));
  }
  if (typeof SmsForwarderModule.getAllSms !== 'function') {
    return Promise.reject(new Error('getAllSms fonksiyonu native modülde bulunamadı. Lütfen uygulamayı yeniden derleyin.'));
  }
  return SmsForwarderModule.getAllSms();
};

export const startForegroundService = (): Promise<void> => {
  try {
    if (!SmsForwarderModule) {
      console.warn('SmsForwarderModule bulunamadı, foreground service başlatılamıyor');
      return Promise.resolve();
    }
    if (typeof SmsForwarderModule.startForegroundService !== 'function') {
      console.warn('startForegroundService fonksiyonu bulunamadı');
      return Promise.resolve();
    }
    return SmsForwarderModule.startForegroundService().catch(err => {
      console.error('Foreground service başlatma hatası:', err);
      return Promise.resolve();
    });
  } catch (error) {
    console.error('startForegroundService catch hatası:', error);
    return Promise.resolve();
  }
};

export const stopForegroundService = (): Promise<void> => {
  try {
    if (!SmsForwarderModule) {
      return Promise.resolve();
    }
    if (typeof SmsForwarderModule.stopForegroundService !== 'function') {
      return Promise.resolve();
    }
    return SmsForwarderModule.stopForegroundService().catch(err => {
      console.error('Foreground service durdurma hatası:', err);
      return Promise.resolve();
    });
  } catch (error) {
    console.error('stopForegroundService catch hatası:', error);
    return Promise.resolve();
  }
};

export type { IncomingSmsEvent, SmsItem };

