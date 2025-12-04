import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForwarder } from '../context/ForwarderProvider';
import { getAllSms, SmsItem } from '../native/SmsForwarderModule';
import { RootStackParamList } from '../types/navigation';

let Contacts: any = null;
try {
  const ContactsModule = require('react-native-contacts');
  Contacts = ContactsModule.default || ContactsModule;
} catch (e) {
  console.warn('react-native-contacts modülü yüklenemedi', e);
}

type Props = NativeStackScreenProps<RootStackParamList, 'RuleForm'>;

const commaToArray = (value: string) =>
  value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

export const RuleFormScreen: React.FC<Props> = ({ navigation, route }) => {
  const { state, addRule } = useForwarder();
  const editingRule = useMemo(() => state.rules.find(rule => rule.id === route.params?.ruleId), [route.params?.ruleId, state.rules]);

  const [label, setLabel] = useState(editingRule?.label ?? '');
  const [senderPattern, setSenderPattern] = useState(editingRule?.senderPattern ?? '');
  const [forwardList, setForwardList] = useState(editingRule?.forwardTo.join(', ') ?? '');
  const [keywords, setKeywords] = useState(editingRule?.keywords?.join(', ') ?? '');
  const [excludeKeywords, setExcludeKeywords] = useState(editingRule?.excludeKeywords?.join(', ') ?? '');
  const [isActive, setIsActive] = useState(editingRule?.isActive ?? true);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [smsList, setSmsList] = useState<SmsItem[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [loadingSms, setLoadingSms] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: editingRule ? 'Kuralı Güncelle' : 'Yeni Kural' });
  }, [editingRule, navigation]);

  const loadSms = async () => {
    setLoadingSms(true);
    try {
      const sms = await getAllSms();
      if (Array.isArray(sms)) {
        setSmsList(sms);
        setShowSmsModal(true);
      } else {
        Alert.alert('Hata', 'SMS listesi alınamadı.');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'SMS\'ler yüklenemedi';
      Alert.alert(
        'SMS Okuma Hatası', 
        `${errorMessage}\n\nLütfen:\n1. READ_SMS izninin verildiğinden emin olun\n2. Uygulamayı yeniden başlatın\n3. Hala çalışmazsa uygulamayı yeniden derleyin`
      );
    } finally {
      setLoadingSms(false);
    }
  };

  const loadContacts = async () => {
    try {
      if (!Contacts) {
        Alert.alert('Hata', 'Rehber modülü yüklenemedi. Lütfen uygulamayı yeniden derleyin.');
        return;
      }
      if (typeof Contacts.requestPermission !== 'function') {
        Alert.alert('Hata', 'Rehber izin fonksiyonu bulunamadı. Lütfen uygulamayı yeniden derleyin.');
        return;
      }
      const permission = await Contacts.requestPermission();
      if (permission === 'authorized' || permission === 'granted') {
        if (typeof Contacts.getAll !== 'function') {
          Alert.alert('Hata', 'Rehber okuma fonksiyonu bulunamadı.');
          return;
        }
        const allContacts = await Contacts.getAll();
        setContacts(allContacts);
        setShowContactsModal(true);
      } else {
        Alert.alert('İzin gerekli', 'Rehber erişimi için izin gerekiyor.');
      }
    } catch (error) {
      Alert.alert('Hata', error instanceof Error ? error.message : 'Rehber yüklenemedi');
    }
  };

  const selectSms = (sms: SmsItem) => {
    setSenderPattern(sms.sender);
    setShowSmsModal(false);
  };

  const selectContact = (contact: any) => {
    if (!contact || !contact.phoneNumbers || contact.phoneNumbers.length === 0) {
      Alert.alert('Uyarı', 'Bu kişinin telefon numarası yok.');
      return;
    }
    const phoneNumbers = contact.phoneNumbers.map((p: any) => p.number.replace(/\s/g, ''));
    const currentNumbers = forwardList ? commaToArray(forwardList) : [];
    const newNumbers = [...new Set([...currentNumbers, ...phoneNumbers])];
    setForwardList(newNumbers.join(', '));
    setShowContactsModal(false);
  };

  const onSave = async () => {
    if (!label || !forwardList) {
      Alert.alert('Eksik alan', 'Kural adı ve hedef numara zorunludur.');
      return;
    }

    const forwardTo = commaToArray(forwardList);
    if (forwardTo.length === 0) {
      Alert.alert('Hedef numara', 'En az bir telefon numarası girin.');
      return;
    }

    try {
      await addRule({
        id: editingRule?.id,
        label,
        senderPattern,
        forwardTo,
        keywords: commaToArray(keywords),
        excludeKeywords: commaToArray(excludeKeywords),
        isActive,
        createdAt: editingRule?.createdAt,
      });
      navigation.goBack();
    } catch (error) {
      Alert.alert('Hata', error instanceof Error ? error.message : 'Kural kaydedilemedi');
    }
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.field}>
          <Text style={styles.label}>Kural Adı</Text>
          <TextInput style={styles.input} value={label} onChangeText={setLabel} placeholder="e-Devlet yönlendirme" />
        </View>

        <View style={styles.field}>
          <View style={styles.row}>
            <Text style={styles.label}>Gönderen Filtre</Text>
            <TouchableOpacity style={styles.secondaryBtn} onPress={loadSms}>
              <Text style={styles.secondaryBtnText}>SMS'lerden Seç</Text>
            </TouchableOpacity>
          </View>
          <TextInput style={styles.input} value={senderPattern} onChangeText={setSenderPattern} placeholder="EDEVLET" />
          <Text style={styles.helper}>Boş bırakılırsa tüm göndericiler eşleşir.</Text>
        </View>

        <View style={styles.field}>
          <View style={styles.row}>
            <Text style={styles.label}>Hedef Numaralar</Text>
            <TouchableOpacity style={styles.secondaryBtn} onPress={loadContacts}>
              <Text style={styles.secondaryBtnText}>Rehberden Seç</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.input}
            value={forwardList}
            onChangeText={setForwardList}
            placeholder="0555...,0532..."
            multiline
          />
          <Text style={styles.helper}>Virgülle ayırarak birden fazla numara ekleyebilirsiniz.</Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Anahtar Kelimeler</Text>
          <TextInput style={styles.input} value={keywords} onChangeText={setKeywords} placeholder="şifre,doğrulama" />
          <Text style={styles.helper}>Birini bulursa eşleşmiş sayılır.</Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Hariç Tutulacaklar</Text>
          <TextInput style={styles.input} value={excludeKeywords} onChangeText={setExcludeKeywords} placeholder="kampanya" />
        </View>

        <View style={[styles.field, styles.row]}>
          <View>
            <Text style={styles.label}>Kural Durumu</Text>
            <Text style={styles.helper}>{isActive ? 'Aktif' : 'Pasif'}</Text>
          </View>
          <Switch value={isActive} onValueChange={setIsActive} />
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={onSave}>
          <Text style={styles.btnText}>{editingRule ? 'Kaydet' : 'Kural Oluştur'}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={showSmsModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>SMS Seç</Text>
              <TouchableOpacity onPress={() => setShowSmsModal(false)}>
                <Text style={styles.modalClose}>Kapat</Text>
              </TouchableOpacity>
            </View>
            {loadingSms ? (
              <Text style={styles.helper}>Yükleniyor...</Text>
            ) : (
              <FlatList
                data={smsList}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.smsItem} onPress={() => selectSms(item)}>
                    <Text style={styles.smsSender}>{item.sender}</Text>
                    <Text style={styles.smsBody} numberOfLines={2}>
                      {item.body}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showContactsModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rehberden Seç</Text>
              <TouchableOpacity onPress={() => setShowContactsModal(false)}>
                <Text style={styles.modalClose}>Kapat</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={contacts}
              keyExtractor={item => item.recordID}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.contactItem} onPress={() => selectContact(item)}>
                  <Text style={styles.contactName}>{item.displayName}</Text>
                  {item.phoneNumbers.length > 0 && (
                    <Text style={styles.contactPhone}>{item.phoneNumbers[0].number}</Text>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: '#fff',
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
    color: '#0f172a',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5f5',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: '#0f172a',
  },
  helper: {
    marginTop: 4,
    color: '#64748b',
    fontSize: 12,
  },
  primaryBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  secondaryBtn: {
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  secondaryBtnText: {
    color: '#2563eb',
    fontWeight: '600',
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalClose: {
    color: '#2563eb',
    fontWeight: '600',
    fontSize: 16,
  },
  smsItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  smsSender: {
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  smsBody: {
    color: '#475467',
    fontSize: 14,
  },
  contactItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  contactName: {
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  contactPhone: {
    color: '#475467',
    fontSize: 14,
  },
});
