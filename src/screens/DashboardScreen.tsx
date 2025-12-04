import React from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForwarder } from '../context/ForwarderProvider';
import { useSmsPermissions, requestNotificationPermission } from '../hooks/useSmsPermissions';
import { RuleCard } from '../components/RuleCard';
import { EmptyState } from '../components/EmptyState';
import { RootStackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

export const DashboardScreen: React.FC<Props> = ({ navigation }) => {
  const { state, deleteRule, setServiceActive, setPermissions } = useForwarder();
  const { request } = useSmsPermissions(setPermissions);

  const onToggleService = async () => {
    await setServiceActive(!state.serviceActive);
  };

  const handleRequestPermissions = async () => {
    try {
      await requestNotificationPermission();
      const permissions = await request();
      const grantedCount = Object.values(permissions).filter(Boolean).length;
      if (grantedCount === 3) {
        Alert.alert('İzinler hazır', 'SMS yönlendirme servisi aktif hale getirilebilir.');
      } else {
        Alert.alert('Eksik izin', 'Tüm SMS izinlerini vermeden yönlendirme yapılamaz.');
      }
    } catch (error) {
      Alert.alert('Hata', error instanceof Error ? error.message : 'İzinler alınamadı');
    }
  };

  if (state.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
        <Text style={styles.meta}>Veriler yükleniyor...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.section}>
        <View style={styles.row}>
          <View>
            <Text style={styles.sectionTitle}>Yönlendirme Servisi</Text>
            <Text style={styles.meta}>{state.serviceActive ? 'Aktif' : 'Pasif'}</Text>
          </View>
          <Switch value={state.serviceActive} onValueChange={onToggleService} />
        </View>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleRequestPermissions}>
          <Text style={styles.btnText}>SMS İzinlerini Kontrol Et</Text>
        </TouchableOpacity>
        {state.serviceActive && (
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>ℹ️ Arka Plan Çalışması</Text>
            <Text style={styles.infoText}>
              Uygulama kapalı olsa bile SMS yönlendirme çalışır. Ancak bazı cihazlarda (Xiaomi, Huawei, Samsung) pil optimizasyonu ayarlarını kapatmanız gerekebilir.
            </Text>
            <Text style={styles.infoText}>
              Ayarlar → Uygulamalar → SMS Yönlendirici → Pil Optimizasyonu → "Optimize Etme"
            </Text>
          </View>
        )}
        <View style={styles.permissionList}>
          <View style={styles.permissionRow}>
            <Text style={styles.meta}>RECEIVE_SMS</Text>
            <Text style={[styles.permissionBadge, state.permissions.receiveSms ? styles.badgeActive : styles.badgeInactive]}>
              {state.permissions.receiveSms ? 'Var' : 'Yok'}
            </Text>
          </View>
          <View style={styles.permissionRow}>
            <Text style={styles.meta}>READ_SMS</Text>
            <Text style={[styles.permissionBadge, state.permissions.readSms ? styles.badgeActive : styles.badgeInactive]}>
              {state.permissions.readSms ? 'Var' : 'Yok'}
            </Text>
          </View>
          <View style={styles.permissionRow}>
            <Text style={styles.meta}>SEND_SMS</Text>
            <Text style={[styles.permissionBadge, state.permissions.sendSms ? styles.badgeActive : styles.badgeInactive]}>
              {state.permissions.sendSms ? 'Var' : 'Yok'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>Kurallar</Text>
          <TouchableOpacity onPress={() => navigation.navigate('RuleForm')}>
            <Text style={styles.link}>Yeni Kural</Text>
          </TouchableOpacity>
        </View>
        {state.rules.length === 0 && (
          <EmptyState title="Henüz kural yok" description="Kurallar gönderen filtrelerine göre SMS yönlendirecek." />
        )}
        {state.rules.map(rule => (
          <RuleCard
            key={rule.id}
            rule={rule}
            onPress={() => navigation.navigate('RuleForm', { ruleId: rule.id })}
            onDelete={() => deleteRule(rule.id)}
          />
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>Geçmiş</Text>
          <TouchableOpacity onPress={() => navigation.navigate('History')}>
            <Text style={styles.link}>Tümü</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.meta}>{state.logs.length} kayıt</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>Hata Logları</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ErrorLogs')}>
            <Text style={[styles.link, state.errorLogs.length > 0 ? styles.errorLink : styles.link]}>
              {state.errorLogs.length > 0 ? `${state.errorLogs.length} hata` : 'Görüntüle'}
            </Text>
          </TouchableOpacity>
        </View>
        {state.errorLogs.length > 0 ? (
          <Text style={styles.meta}>Son hata: {new Date(state.errorLogs[0]?.timestamp || '').toLocaleString('tr-TR')}</Text>
        ) : (
          <Text style={styles.meta}>Henüz hata kaydedilmedi</Text>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 60,
    backgroundColor: '#f8fafc',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  meta: {
    color: '#475467',
    marginTop: 4,
  },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  link: {
    color: '#2563eb',
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionList: {
    marginTop: 12,
  },
  permissionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  permissionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    color: '#fff',
    fontWeight: '600',
    minWidth: 56,
    textAlign: 'center',
  },
  badgeActive: {
    backgroundColor: '#16a34a',
  },
  badgeInactive: {
    backgroundColor: '#a3a3a3',
  },
  infoBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 6,
  },
  infoText: {
    fontSize: 12,
    color: '#1e3a8a',
    lineHeight: 18,
    marginTop: 4,
  },
  errorLink: {
    color: '#ef4444',
  },
});

