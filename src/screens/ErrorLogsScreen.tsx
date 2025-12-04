import React, { useMemo } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { format } from 'date-fns';
import { useForwarder } from '../context/ForwarderProvider';
import { RootStackParamList } from '../types/navigation';
import { EmptyState } from '../components/EmptyState';

type Props = NativeStackScreenProps<RootStackParamList, 'ErrorLogs'>;

export const ErrorLogsScreen: React.FC<Props> = () => {
  const { state } = useForwarder();

  const data = useMemo(
    () => [...state.errorLogs].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)),
    [state.errorLogs],
  );

  return (
    <View style={styles.container}>
      {data.length === 0 ? (
        <EmptyState title="Hata logu yok" description="Henüz hata kaydedilmedi." />
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.header}>
                <Text style={styles.source}>{item.source}</Text>
                <Text style={styles.timestamp}>{format(new Date(item.timestamp), 'dd.MM.yyyy HH:mm:ss')}</Text>
              </View>
              <Text style={styles.message}>{item.message}</Text>
              {item.stack && (
                <ScrollView style={styles.stackContainer} nestedScrollEnabled>
                  <Text style={styles.stack}>{item.stack}</Text>
                </ScrollView>
              )}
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
    backgroundColor: '#f8fafc',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    marginBottom: 0,
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  source: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ef4444',
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  timestamp: {
    fontSize: 11,
    color: '#64748b',
  },
  message: {
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 8,
    lineHeight: 20,
  },
  stackContainer: {
    maxHeight: 200,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  stack: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#475467',
  },
});

