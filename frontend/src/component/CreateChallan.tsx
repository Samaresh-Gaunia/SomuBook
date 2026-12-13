import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';

import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_URL } from '../config/api';
import ShowAppAlert from './ShowAppAlert';

type ClientType = {
  _id: string;
  name: string;
  mobile: string;
};

type ItemType = {
  name: string;
  hsnSac: string;
  quantity: number;
  rate: number;
  gstRate: number;
};

const CreateChallan = () => {
  const navigation = useNavigation<any>();

  const [clients, setClients] = useState<ClientType[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<ClientType | null>(null);

  const [itemName, setItemName] = useState('');
  const [hsnSac, setHsnSac] = useState('');
  const [warranty, setWarranty] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [rate, setRate] = useState('');
  const [gstRate, setGstRate] = useState('0');

  const [items, setItems] = useState<ItemType[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Custom alert state
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<'success' | 'error' | 'warning'>(
    'success',
  );
  const [alertButtonText, setAlertButtonText] = useState('OK');
  const [alertCancelText, setAlertCancelText] = useState<string | undefined>(
    undefined,
  );
  const [alertCallback, setAlertCallback] = useState<(() => void) | undefined>(
    undefined,
  );

  const showAppAlert = (
    title: string,
    message: string,
    type: 'success' | 'error' | 'warning' = 'success',
    buttonText = 'OK',
    callback?: () => void,
    cancelText?: string,
  ) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertType(type);
    setAlertButtonText(buttonText);
    setAlertCallback(() => callback);
    setAlertCancelText(cancelText);
    setAlertVisible(true);
  };

  const closeAppAlert = () => {
    setAlertVisible(false);
    setAlertCallback(undefined);
    setAlertCancelText(undefined);
  };

  const handleAlertPress = () => {
    const callback = alertCallback;
    closeAppAlert();
    callback?.();
  };

  const getToken = async () => {
    const token = await AsyncStorage.getItem('token');

    if (!token) {
      throw new Error('Please login again.');
    }

    return token;
  };

  // Load clients from backend
  const loadClients = async () => {
    try {
      setLoading(true);

      const token = await getToken();

      const response = await fetch(`${API_URL}/api/clients`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load clients.');
      }

      setClients(Array.isArray(data) ? data : data.clients || []);
    } catch (error: any) {
      showAppAlert(
        'Unable to Load Clients',
        error.message || 'Please try again.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadClients();
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (alertVisible) {
            closeAppAlert();
            return true;
          }

          navigation.goBack();
          return true;
        },
      );

      return () => subscription.remove();
    }, [navigation, alertVisible]),
  );

  // Search clients by name or mobile
  const filteredClients = clients.filter(client => {
    const query = clientSearch.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return (
      client.name.toLowerCase().includes(query) ||
      String(client.mobile).includes(query)
    );
  });

  // Show first 3 clients when search is empty.
  // Show matching clients when user types.
  const displayedClients = clientSearch.trim()
    ? filteredClients
    : filteredClients.slice(0, 3);

  const subtotal = items.reduce(
    (total, item) => total + item.quantity * item.rate,
    0,
  );

  const totalGST = items.reduce(
    (total, item) => total + (item.quantity * item.rate * item.gstRate) / 100,
    0,
  );

  const grandTotal = subtotal + totalGST;

  const formatMoney = (amount: number) => {
    return `₹${amount.toFixed(2)}`;
  };

  // Select a client
  const selectClient = (client: ClientType) => {
    setSelectedClient(client);
    setClientSearch('');
  };

  // Change selected client
  const changeClient = () => {
    setSelectedClient(null);
    setClientSearch('');
  };

  // Add item
  const addItem = () => {
    const qty = Number(quantity);
    const itemRate = Number(rate);
    const gst = Number(gstRate);

    if (!itemName.trim()) {
      showAppAlert('Missing Item', 'Please enter item name.', 'warning');
      return;
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      showAppAlert('Invalid Quantity', 'Enter a valid quantity.', 'warning');
      return;
    }

    if (rate.trim() === '' || !Number.isFinite(itemRate) || itemRate < 0) {
      showAppAlert('Invalid Rate', 'Enter a valid item rate.', 'warning');
      return;
    }

    if (!Number.isFinite(gst) || gst < 0 || gst > 100) {
      showAppAlert('Invalid GST', 'Enter GST between 0 and 100.', 'warning');
      return;
    }

    const newItem: ItemType = {
      name: itemName.trim(),
      hsnSac: hsnSac.trim(),
      quantity: qty,
      rate: itemRate,
      gstRate: gst,
    };

    setItems(previous => [...previous, newItem]);

    setItemName('');
    setHsnSac('');
    setQuantity('1');
    setRate('');
    setGstRate('0');

    showAppAlert(
      'Item Added',
      'Item has been added to the challan.',
      'success',
    );
  };

  const removeItem = (index: number) => {
    setItems(previous =>
      previous.filter((_, itemIndex) => itemIndex !== index),
    );
  };

  // Save challan
  const saveChallan = async () => {
    if (!selectedClient) {
      showAppAlert('Select Client', 'Please select a client first.', 'warning');
      return;
    }

    if (items.length === 0) {
      showAppAlert('Add Items', 'Please add at least one item.', 'warning');
      return;
    }

    try {
      setSaving(true);

      const token = await getToken();

      const response = await fetch(`${API_URL}/api/challans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          client: selectedClient._id,
          date: new Date().toISOString(),
          items,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save challan.');
      }

      const createdChallan = data.challan || data;

      if (!createdChallan._id) {
        throw new Error('Challan ID was not returned by the server.');
      }

      showAppAlert(
        'Success',
        'Challan created successfully.',
        'success',
        'Continue',
        () => {
          navigation.replace('ChallanDetails', {
            challanId: createdChallan._id,
            openPayment: true,
          });
        },
      );
    } catch (error: any) {
      showAppAlert(
        'Save Failed',
        error.message || 'Unable to create challan.',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* HEADER */}

          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.navigate('Dashboard')}
            >
              <View style={styles.logoContainer}>
                <Image
                  source={require('../assets/Somubook Invoice & Book Logo.png')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
            </TouchableOpacity>

            <Text style={styles.headerTitle}>SomuBook</Text>

            <View style={{ width: 42 }} />
          </View>

          <Text style={styles.title}>Create New Challan</Text>

          <Text style={styles.subtitle}>Select client and add items</Text>

          {/* CLIENT SECTION */}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Client Details</Text>

            {/* SEARCH BAR */}

            <TextInput
              style={styles.input}
              placeholder="Search client by name or mobile"
              placeholderTextColor="#777"
              value={clientSearch}
              onChangeText={value => {
                setClientSearch(value);
                setSelectedClient(null);
              }}
            />

            {/* SELECTED CLIENT */}

            {selectedClient && (
              <View style={styles.selectedClient}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.clientName}>{selectedClient.name}</Text>

                  <Text style={styles.mutedText}>{selectedClient.mobile}</Text>

                  <Text style={styles.selectedText}>✓ Client Selected</Text>
                </View>

                <TouchableOpacity onPress={changeClient}>
                  <Text style={styles.changeText}>Change</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* CLIENT SUGGESTIONS */}

            {!selectedClient && (
              <View style={styles.suggestionsBox}>
                <Text style={styles.suggestionHeading}>
                  {clientSearch.trim() ? 'Search Results' : 'Recent Clients'}
                </Text>

                {loading ? (
                  <ActivityIndicator color="#A78BFA" style={{ margin: 15 }} />
                ) : displayedClients.length > 0 ? (
                  displayedClients.map(client => (
                    <TouchableOpacity
                      key={client._id}
                      style={styles.clientOption}
                      onPress={() => selectClient(client)}
                    >
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {client.name?.charAt(0)?.toUpperCase() || 'C'}
                        </Text>
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={styles.clientName}>{client.name}</Text>

                        <Text style={styles.mutedText}>{client.mobile}</Text>
                      </View>

                      <Text style={styles.selectText}>Select</Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.noClientText}>
                    {clientSearch.trim()
                      ? 'No client found. Try another name or mobile number.'
                      : 'No clients available. Please add a client first.'}
                  </Text>
                )}
              </View>
            )}

            <View style={styles.divider} />

            {/* ITEM SECTION */}

            <Text style={styles.sectionTitle}>Add Item Details</Text>

            <Text style={styles.label}>Item Name *</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter item name"
              placeholderTextColor="#777"
              value={itemName}
              onChangeText={setItemName}
            />

            {/* <Text style={styles.label}>HSN / SAC</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter HSN / SAC"
              placeholderTextColor="#777"
              value={hsnSac}
              onChangeText={setHsnSac}
            /> */}

            <Text style={styles.label}>Warranty</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter warranty (optional)"
              placeholderTextColor="#777"
              value={warranty}
              onChangeText={setWarranty}
            />

            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={styles.label}>Quantity *</Text>

                <TextInput
                  style={styles.input}
                  placeholder="1"
                  placeholderTextColor="#777"
                  keyboardType="decimal-pad"
                  value={quantity}
                  onChangeText={setQuantity}
                />
              </View>

              <View style={styles.half}>
                <Text style={styles.label}>Rate (₹) *</Text>

                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  placeholderTextColor="#777"
                  keyboardType="decimal-pad"
                  value={rate}
                  onChangeText={setRate}
                />
              </View>
            </View>

            <Text style={styles.label}>GST Rate (%)</Text>

            <TextInput
              style={styles.input}
              placeholder="18"
              placeholderTextColor="#777"
              keyboardType="decimal-pad"
              value={gstRate}
              onChangeText={setGstRate}
            />

            <TouchableOpacity style={styles.secondaryButton} onPress={addItem}>
              <Text style={styles.secondaryButtonText}>+ Add Item</Text>
            </TouchableOpacity>

            {/* ADDED ITEMS */}

            {items.map((item, index) => (
              <View key={index} style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.name}</Text>

                    <Text style={styles.mutedText}>
                      Qty: {item.quantity} × {formatMoney(item.rate)}
                    </Text>

                    <Text style={styles.mutedText}>GST: {item.gstRate}%</Text>

                    <Text style={styles.itemAmount}>
                      {formatMoney(
                        item.quantity * item.rate * (1 + item.gstRate / 100),
                      )}
                    </Text>
                  </View>

                  <TouchableOpacity onPress={() => removeItem(index)}>
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* TOTALS */}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{formatMoney(subtotal)}</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total GST</Text>
              <Text style={styles.totalValue}>{formatMoney(totalGST)}</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.grandTotalLabel}>Grand Total</Text>

              <Text style={styles.grandTotalValue}>
                {formatMoney(grandTotal)}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.saveButton, saving && { opacity: 0.6 }]}
              onPress={saveChallan}
              disabled={saving}
            >
              <Text style={styles.saveButtonText}>
                {saving
                  ? 'Saving Challan...'
                  : 'Save Challan & Continue to Payment'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* CUSTOM ALERT */}

      <ShowAppAlert
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        type={alertType}
        buttonText={alertButtonText}
        cancelText={alertCancelText}
        onPress={handleAlertPress}
        onCancel={closeAppAlert}
        onClose={closeAppAlert}
      />
    </SafeAreaView>
  );
};

export default CreateChallan;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B16',
  },

  scroll: {
    padding: 20,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#111827',
    justifyContent: 'center',
    alignItems: 'center',
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -5,
  },

  logoImage: {
    width: 50,
    height: 50,
    // alignSelf: 'center',
  },

  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  title: {
    color: '#fff',
    fontSize: 27,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#9CA3AF',
    marginTop: 6,
    marginBottom: 20,
  },

  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 17,
    padding: 17,
  },

  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 13,
  },

  label: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 7,
  },

  input: {
    height: 49,
    backgroundColor: '#080B16',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 10,
    paddingHorizontal: 13,
    color: '#fff',
    marginBottom: 13,
  },

  suggestionsBox: {
    backgroundColor: '#080B16',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },

  suggestionHeading: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
    textTransform: 'uppercase',
  },

  clientOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 10,
    padding: 11,
    marginBottom: 8,
  },

  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#292044',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  avatarText: {
    color: '#C4B5FD',
    fontWeight: 'bold',
    fontSize: 16,
  },

  selectedClient: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#292044',
    borderWidth: 1,
    borderColor: '#7C3AED',
    borderRadius: 10,
    padding: 13,
    marginBottom: 12,
  },

  clientName: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },

  mutedText: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 5,
  },

  selectedText: {
    color: '#86EFAC',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 6,
  },

  selectText: {
    color: '#C4B5FD',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 8,
  },

  changeText: {
    color: '#C4B5FD',
    fontWeight: 'bold',
    padding: 8,
  },

  noClientText: {
    color: '#9CA3AF',
    textAlign: 'center',
    padding: 15,
    lineHeight: 20,
  },

  divider: {
    height: 1,
    backgroundColor: '#293044',
    marginVertical: 16,
  },

  row: {
    flexDirection: 'row',
    gap: 10,
  },

  half: {
    flex: 1,
  },

  secondaryButton: {
    backgroundColor: '#292044',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 3,
  },

  secondaryButtonText: {
    color: '#C4B5FD',
    fontWeight: 'bold',
  },

  itemCard: {
    backgroundColor: '#080B16',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 11,
    padding: 12,
    marginTop: 10,
  },

  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  itemName: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },

  itemAmount: {
    color: '#A78BFA',
    fontWeight: 'bold',
    marginTop: 6,
  },

  removeText: {
    color: '#FCA5A5',
    padding: 7,
    fontWeight: 'bold',
  },

  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 7,
  },

  totalLabel: {
    color: '#9CA3AF',
  },

  totalValue: {
    color: '#fff',
    fontWeight: '600',
  },

  grandTotalLabel: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },

  grandTotalValue: {
    color: '#A78BFA',
    fontWeight: 'bold',
    fontSize: 18,
  },

  saveButton: {
    backgroundColor: '#7C3AED',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },

  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
