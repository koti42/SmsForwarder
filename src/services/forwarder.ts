import { generateId } from '../utils/idGenerator';
import { sendNativeSms } from '../native/SmsForwarderModule';
import { ForwardLog, ForwardRule } from '../types';
import { loadLogs, loadRules, loadServiceState, persistLogs, appendErrorLog } from '../storage/storage';

export type SmsPayload = {
  sender: string;
  body: string;
  timestamp: number;
};

const normalize = (value: string | null | undefined): string => {
  if (!value || typeof value !== 'string') {
    return '';
  }
  return value.trim().toLowerCase();
};

export const matchRule = (rule: ForwardRule, payload: SmsPayload): boolean => {
  try {
    if (!rule || !payload) {
      return false;
    }

    if (!rule.isActive) {
      return false;
    }

    const senderPattern = normalize(rule.senderPattern);
    const senderText = normalize(payload.sender);

    if (senderPattern.length > 0 && !senderText.includes(senderPattern)) {
      return false;
    }

    const message = normalize(payload.body);

    if (rule.keywords && Array.isArray(rule.keywords) && rule.keywords.length > 0) {
      const containsKeyword = rule.keywords.some(keyword => {
        const normalizedKeyword = normalize(keyword);
        return normalizedKeyword.length > 0 && message.includes(normalizedKeyword);
      });
      if (!containsKeyword) {
        return false;
      }
    }

    if (rule.excludeKeywords && Array.isArray(rule.excludeKeywords) && rule.excludeKeywords.length > 0) {
      const containsExcluded = rule.excludeKeywords.some(keyword => {
        const normalizedKeyword = normalize(keyword);
        return normalizedKeyword.length > 0 && message.includes(normalizedKeyword);
      });
      if (containsExcluded) {
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('matchRule hatası:', error);
    return false;
  }
};

const appendLog = async (log: ForwardLog) => {
  try {
    if (!log || !log.id) {
      console.warn('Geçersiz log:', log);
      return;
    }
    const existing = await loadLogs();
    const updated = [log, ...existing].slice(0, 200);
    await persistLogs(updated);
  } catch (error) {
    console.error('appendLog hatası:', error);
  }
};

const forwardMessage = async (rule: ForwardRule, payload: SmsPayload) => {
  try {
    if (!rule || !rule.forwardTo || rule.forwardTo.length === 0) {
      throw new Error('Yönlendirme adresi bulunamadı');
    }

    if (!payload || !payload.body) {
      throw new Error('SMS içeriği bulunamadı');
    }

    const errors: string[] = [];
    let successCount = 0;
    
    for (const destination of rule.forwardTo) {
      if (!destination || typeof destination !== 'string' || destination.trim().length === 0) {
        console.warn('Geçersiz hedef numara:', destination);
        errors.push(`${destination}: Geçersiz numara`);
        continue;
      }
      
      try {
        await sendNativeSms(destination.trim(), payload.body || '');
        successCount++;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Bilinmeyen hata';
        console.error(`SMS gönderme hatası (${destination}):`, errorMsg);
        errors.push(`${destination}: ${errorMsg}`);
        
        try {
          await appendErrorLog({
            message: `SMS gönderme hatası (Hedef: ${destination}, Kural: ${rule.label || 'Bilinmeyen'}): ${errorMsg}`,
            stack: error instanceof Error ? error.stack : undefined,
            timestamp: new Date().toISOString(),
            source: 'forwarder.ts (forwardMessage)',
          });
        } catch (logError) {
          console.error('Hata log kaydedilemedi:', logError);
        }
      }
    }

    if (successCount === 0 && errors.length > 0) {
      throw new Error(`Tüm SMS gönderimleri başarısız: ${errors.join(', ')}`);
    }
  } catch (error) {
    console.error('forwardMessage hatası:', error);
    throw error;
  }
};

export const processSmsPayload = async (payload: SmsPayload, rules?: ForwardRule[]) => {
  try {
    if (!payload || !payload.sender || !payload.body) {
      console.warn('Geçersiz SMS payload:', payload);
      return;
    }

    const serviceActive = await loadServiceState();
    if (!serviceActive) {
      return;
    }

    const availableRules = rules ?? (await loadRules());
    if (!Array.isArray(availableRules)) {
      console.warn('Kurallar yüklenemedi');
      return;
    }

    const matched = availableRules.filter(rule => rule && matchRule(rule, payload));

    if (matched.length === 0) {
      return;
    }

    for (const rule of matched) {
      if (!rule || !rule.forwardTo || rule.forwardTo.length === 0) {
        continue;
      }

      try {
        await forwardMessage(rule, payload);
        await appendLog({
          id: generateId(),
          ruleId: rule.id,
          body: payload.body || '',
          forwardedTo: [...rule.forwardTo],
          sender: payload.sender || '',
          status: 'success',
          timestamp: new Date(payload.timestamp || Date.now()).toISOString(),
          note: `${rule.forwardTo.length} numaraya iletildi`,
        });
      } catch (error) {
        console.error('SMS yönlendirme hatası:', error);
        const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata';
        const errorStack = error instanceof Error ? error.stack : undefined;
        
        try {
          await appendErrorLog({
            message: `SMS yönlendirme hatası (Kural: ${rule.label}): ${errorMessage}`,
            stack: errorStack,
            timestamp: new Date().toISOString(),
            source: 'forwarder.ts',
          });
        } catch (logError) {
          console.error('Hata log kaydedilemedi:', logError);
        }

        try {
          await appendLog({
            id: generateId(),
            ruleId: rule.id,
            body: payload.body || '',
            forwardedTo: [...rule.forwardTo],
            sender: payload.sender || '',
            status: 'failed',
            timestamp: new Date(payload.timestamp || Date.now()).toISOString(),
            note: errorMessage,
          });
        } catch (logError) {
          console.error('Log kaydetme hatası:', logError);
        }
      }
    }
  } catch (error) {
    console.error('SMS işleme hatası:', error);
    const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata';
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    try {
      await appendErrorLog({
        message: `SMS işleme hatası: ${errorMessage}`,
        stack: errorStack,
        timestamp: new Date().toISOString(),
        source: 'forwarder.ts',
      });
    } catch (logError) {
      console.error('Hata log kaydedilemedi:', logError);
    }
  }
};

