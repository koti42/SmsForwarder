import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { format } from 'date-fns';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForwarder } from '../context/ForwarderProvider';
import { EmptyState } from '../components/EmptyState';
import { RootStackParamList } from '../types/navigation';
import { ForwardLogStatus } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

export const HistoryScreen: React.FC<Props> = () => {
  const { state } = useForwarder();

  const data = useMemo(() => [...state.logs].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)), [state.logs]);
  const statusStyles: Record<ForwardLogStatus, any> = {
    success: styles.status_success,
    failed: styles.status_failed,
    skipped: styles.status_skipped,
  };

  return (
    <View style={styles.container}>
      {data.length === 0 ? (
        <EmptyState title="Geçmiş boş" description="Henüz SMS yönlendirmesi yapılmadı." />
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.sender}>{item.sender}</Text>
                <Text style={[styles.badge, statusStyles[item.status]]}>{item.status}</Text>
              </View>
              <Text style={styles.message} numberOfLines={3}>
                {item.body}
              </Text>
              <Text style={styles.meta}>→ {item.forwardedTo.join(', ')}</Text>
              <Text style={styles.timestamp}>{format(new Date(item.timestamp), 'dd.MM.yyyy HH:mm')}</Text>
              {item.note && <Text style={styles.note}>{item.note}</Text>}
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f8fafc',
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sender: {
    fontWeight: '700',
    color: '#0f172a',
  },
  message: {
    color: '#0f172a',
    marginBottom: 6,
  },
  meta: {
    color: '#475467',
    fontSize: 13,
  },
  timestamp: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 6,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 12,
    textTransform: 'uppercase',
    fontWeight: '700',
    color: '#fff',
  },
  status_success: {
    backgroundColor: '#16a34a',
  },
  status_failed: {
    backgroundColor: '#dc2626',
  },
  status_skipped: {
    backgroundColor: '#a3a3a3',
  },
  note: {
    marginTop: 6,
    fontSize: 12,
    color: '#4b5563',
  },
});

