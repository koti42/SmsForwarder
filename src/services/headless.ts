import { processSmsPayload, SmsPayload } from './forwarder';
import { appendErrorLog } from '../storage/storage';

export default async (taskData: any) => {
  try {
    const payload: SmsPayload = {
      sender: taskData?.sender || '',
      body: taskData?.body || '',
      timestamp: taskData?.timestamp || Date.now(),
    };
    await processSmsPayload(payload);
  } catch (error) {
    console.error('Headless task hatası:', error);
    const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata';
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    try {
      await appendErrorLog({
        message: `Headless task hatası: ${errorMessage}`,
        stack: errorStack,
        timestamp: new Date().toISOString(),
        source: 'headless.ts',
      });
    } catch (logError) {
      console.error('Hata log kaydedilemedi:', logError);
    }
  }
};

