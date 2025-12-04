import React from 'react';
import { GestureResponderEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { ForwardRule } from '../types';

type Props = {
  rule: ForwardRule;
  onPress: () => void;
  onDelete: () => void;
};

export const RuleCard: React.FC<Props> = ({ rule, onPress, onDelete }) => {
  return (
    <Pressable style={[styles.card, !rule.isActive && styles.cardDisabled]} onPress={onPress}>
      <View style={styles.header}>
        <Text style={styles.title}>{rule.label}</Text>
        <Text style={[styles.badge, rule.isActive ? styles.badgeActive : styles.badgeInactive]}>
          {rule.isActive ? 'Açık' : 'Kapalı'}
        </Text>
      </View>
      <Text style={styles.meta}>Gönderen filtre: {rule.senderPattern || 'Tümü'}</Text>
      <Text style={styles.meta}>Hedef: {rule.forwardTo.join(', ')}</Text>
      {rule.keywords && rule.keywords.length > 0 && <Text style={styles.meta}>Anahtarlar: {rule.keywords.join(', ')}</Text>}
      {rule.excludeKeywords && rule.excludeKeywords.length > 0 && (
        <Text style={styles.meta}>Hariç: {rule.excludeKeywords.join(', ')}</Text>
      )}
      <Pressable
        style={styles.deleteBtn}
        onPress={(event: GestureResponderEvent) => {
          event.stopPropagation();
          onDelete();
        }}>
        <Text style={styles.deleteText}>Sil</Text>
      </Pressable>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  cardDisabled: {
    opacity: 0.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#101828',
  },
  badge: {
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    color: '#fff',
  },
  badgeActive: {
    backgroundColor: '#15803d',
  },
  badgeInactive: {
    backgroundColor: '#a1a1aa',
  },
  meta: {
    fontSize: 13,
    color: '#475467',
    marginTop: 4,
  },
  deleteBtn: {
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  deleteText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '500',
  },
});

