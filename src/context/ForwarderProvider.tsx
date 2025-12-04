import React, { createContext, useContext, useEffect, useMemo, useReducer, useCallback } from 'react';
import { Alert } from 'react-native';
import { generateId } from '../utils/idGenerator';
import {
  loadLogs,
  loadPermissions,
  loadRules,
  loadServiceState,
  persistLogs,
  persistPermissions,
  persistRules,
  persistServiceState,
  loadErrorLogs,
  persistErrorLogs,
  appendErrorLog as persistErrorLog,
} from '../storage/storage';
import { ForwardLog, ForwardRule, ForwarderState, PermissionState, ErrorLog } from '../types';

type ForwarderAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_RULES'; payload: ForwardRule[] }
  | { type: 'SET_LOGS'; payload: ForwardLog[] }
  | { type: 'SET_SERVICE'; payload: boolean }
  | { type: 'UPSERT_RULE'; payload: ForwardRule }
  | { type: 'DELETE_RULE'; payload: string }
  | { type: 'ADD_LOG'; payload: ForwardLog }
  | { type: 'SET_PERMISSIONS'; payload: PermissionState }
  | { type: 'SET_ERROR_LOGS'; payload: ErrorLog[] }
  | { type: 'ADD_ERROR_LOG'; payload: ErrorLog };

const defaultPermissions: PermissionState = {
  readSms: false,
  receiveSms: false,
  sendSms: false,
};

const initialState: ForwarderState = {
  isLoading: true,
  serviceActive: true,
  permissions: defaultPermissions,
  rules: [],
  logs: [],
  errorLogs: [],
};

const reducer = (state: ForwarderState, action: ForwarderAction): ForwarderState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_RULES':
      return { ...state, rules: action.payload };
    case 'SET_LOGS':
      return { ...state, logs: action.payload };
    case 'SET_SERVICE':
      return { ...state, serviceActive: action.payload };
    case 'UPSERT_RULE': {
      const exists = state.rules.find(rule => rule.id === action.payload.id);
      const rules = exists
        ? state.rules.map(rule => (rule.id === action.payload.id ? action.payload : rule))
        : [...state.rules, action.payload];
      return { ...state, rules };
    }
    case 'DELETE_RULE':
      return { ...state, rules: state.rules.filter(rule => rule.id !== action.payload) };
    case 'ADD_LOG': {
      const logs = [action.payload, ...state.logs].slice(0, 200);
      return { ...state, logs };
    }
    case 'SET_PERMISSIONS':
      return { ...state, permissions: action.payload };
    case 'SET_ERROR_LOGS':
      return { ...state, errorLogs: action.payload };
    case 'ADD_ERROR_LOG': {
      const logs = [action.payload, ...state.errorLogs].slice(0, 100);
      return { ...state, errorLogs: logs };
    }
    default:
      return state;
  }
};

type ForwarderContextValue = {
  state: ForwarderState;
  addRule: (rule: Omit<ForwardRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  appendLog: (log: Omit<ForwardLog, 'id'>) => Promise<void>;
  setServiceActive: (active: boolean) => Promise<void>;
  refresh: () => Promise<void>;
  setPermissions: (next: PermissionState) => void;
  addErrorLog: (log: Omit<ErrorLog, 'id'>) => Promise<void>;
};

const ForwarderContext = createContext<ForwarderContextValue | undefined>(undefined);

export const ForwarderProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const refresh = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const [rules, logs, serviceActive, permissions, errorLogs] = await Promise.all([
        loadRules().catch(() => []),
        loadLogs().catch(() => []),
        loadServiceState().catch(() => true),
        loadPermissions().catch(() => defaultPermissions),
        loadErrorLogs().catch(() => []),
      ]);
      dispatch({ type: 'SET_RULES', payload: Array.isArray(rules) ? rules : [] });
      dispatch({ type: 'SET_LOGS', payload: Array.isArray(logs) ? logs : [] });
      dispatch({ type: 'SET_SERVICE', payload: typeof serviceActive === 'boolean' ? serviceActive : true });
      dispatch({ type: 'SET_PERMISSIONS', payload: permissions || defaultPermissions });
      dispatch({ type: 'SET_ERROR_LOGS', payload: Array.isArray(errorLogs) ? errorLogs : [] });
    } catch (error) {
      console.error('Refresh hatası:', error);
      dispatch({ type: 'SET_RULES', payload: [] });
      dispatch({ type: 'SET_LOGS', payload: [] });
      dispatch({ type: 'SET_SERVICE', payload: true });
      dispatch({ type: 'SET_PERMISSIONS', payload: defaultPermissions });
      dispatch({ type: 'SET_ERROR_LOGS', payload: [] });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    
    const initRefresh = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 1000));
        if (!isMounted) return;
        await refresh();
      } catch (error) {
        console.error('İlk refresh hatası:', error);
        if (isMounted) {
          dispatch({ type: 'SET_LOADING', payload: false });
          dispatch({ type: 'SET_RULES', payload: [] });
          dispatch({ type: 'SET_LOGS', payload: [] });
          dispatch({ type: 'SET_SERVICE', payload: true });
          dispatch({ type: 'SET_PERMISSIONS', payload: defaultPermissions });
          dispatch({ type: 'SET_ERROR_LOGS', payload: [] });
        }
      }
    };

    const timeout = setTimeout(initRefresh, 2000);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
    };
  }, [refresh]);

  const addRule = useCallback(async (rule: Omit<ForwardRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: string }) => {
    try {
      if (!rule || !rule.label) {
        throw new Error('Kural etiketi gerekli');
      }

      const existingRule = rule.id ? state.rules.find(r => r.id === rule.id) : null;
      const withDefaults: ForwardRule = {
        ...rule,
        id: rule.id ?? generateId(),
        createdAt: rule.createdAt ?? existingRule?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        keywords: Array.isArray(rule.keywords) ? rule.keywords : [],
        excludeKeywords: Array.isArray(rule.excludeKeywords) ? rule.excludeKeywords : [],
        forwardTo: Array.isArray(rule.forwardTo) ? rule.forwardTo : [],
        isActive: typeof rule.isActive === 'boolean' ? rule.isActive : true,
      };

      const nextRules = state.rules.some(r => r.id === withDefaults.id)
        ? state.rules.map(r => (r.id === withDefaults.id ? withDefaults : r))
        : [...state.rules, withDefaults];
      dispatch({ type: 'SET_RULES', payload: nextRules });
      await persistRules(nextRules);
    } catch (error) {
      console.error('addRule hatası:', error);
      throw error;
    }
  }, [state.rules]);

  const deleteRule = useCallback(async (id: string) => {
    const nextRules = state.rules.filter(rule => rule.id !== id);
    dispatch({ type: 'SET_RULES', payload: nextRules });
    await persistRules(nextRules);
  }, [state.rules]);

  const appendLog = useCallback(async (log: Omit<ForwardLog, 'id'>) => {
    try {
      if (!log) {
        return;
      }
      const nextLog: ForwardLog = { ...log, id: generateId() };
      dispatch({ type: 'ADD_LOG', payload: nextLog });
      const updatedLogs = [nextLog, ...state.logs].slice(0, 200);
      await persistLogs(updatedLogs);
    } catch (error) {
      console.error('appendLog hatası:', error);
    }
  }, [state.logs]);

  const setServiceActive = useCallback(async (active: boolean) => {
    try {
      dispatch({ type: 'SET_SERVICE', payload: active });
      await persistServiceState(active);
    } catch (error) {
      console.error('setServiceActive hatası:', error);
    }
  }, []);

  const setPermissions = useCallback(async (next: PermissionState) => {
    dispatch({ type: 'SET_PERMISSIONS', payload: next });
    await persistPermissions(next);
  }, []);

  const addErrorLog = useCallback(async (log: Omit<ErrorLog, 'id'>) => {
    try {
      if (!log || !log.message) {
        return;
      }
      const errorLog: ErrorLog = {
        ...log,
        id: generateId(),
        timestamp: log.timestamp || new Date().toISOString(),
        source: log.source || 'Unknown',
      };
      dispatch({ type: 'ADD_ERROR_LOG', payload: errorLog });
      await persistErrorLog(log);
    } catch (error) {
      console.error('addErrorLog hatası:', error);
    }
  }, []);

  const value = useMemo<ForwarderContextValue>(
    () => ({
      state,
      addRule,
      deleteRule,
      appendLog,
      setServiceActive,
      refresh,
      setPermissions,
      addErrorLog,
    }),
    [addRule, appendLog, deleteRule, refresh, setPermissions, setServiceActive, state, addErrorLog],
  );

  return <ForwarderContext.Provider value={value}>{children}</ForwarderContext.Provider>;
};

export const useForwarder = () => {
  const ctx = useContext(ForwarderContext);
  if (!ctx) {
    throw new Error('useForwarder yalnızca ForwarderProvider içinde kullanılabilir.');
  }
  return ctx;
};

