import { PermissionsAndroid, Platform } from 'react-native';
import { useCallback } from 'react';
import { PermissionState } from '../types';

const PERMISSIONS = [
  PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
  PermissionsAndroid.PERMISSIONS.SEND_SMS,
  PermissionsAndroid.PERMISSIONS.READ_SMS,
] as const;

const NOTIFICATION_PERMISSION = 'android.permission.POST_NOTIFICATIONS';

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android' || Platform.Version < 33) {
    return true;
  }

  try {
    const result = await PermissionsAndroid.request(NOTIFICATION_PERMISSION);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch (error) {
    console.error('Notification izni hatası:', error);
    return false;
  }
};

export const requestSmsPermissions = async (): Promise<PermissionState> => {
  const result = await PermissionsAndroid.requestMultiple(PERMISSIONS);
  return {
    receiveSms: result[PermissionsAndroid.PERMISSIONS.RECEIVE_SMS] === PermissionsAndroid.RESULTS.GRANTED,
    sendSms: result[PermissionsAndroid.PERMISSIONS.SEND_SMS] === PermissionsAndroid.RESULTS.GRANTED,
    readSms: result[PermissionsAndroid.PERMISSIONS.READ_SMS] === PermissionsAndroid.RESULTS.GRANTED,
  };
};

export const useSmsPermissions = (setPermissions: (state: PermissionState) => void) => {
  const request = useCallback(async () => {
    const permissions = await requestSmsPermissions();
    setPermissions(permissions);
    return permissions;
  }, [setPermissions]);

  return { request };
};

