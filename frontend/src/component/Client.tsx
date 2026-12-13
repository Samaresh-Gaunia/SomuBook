import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  BackHandler,
  Image,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_URL } from '../config/api';
import ShowAppAlert from './ShowAppAlert';

interface ClientType {
  _id: string;
  name: string;
  mobile: string;
  email?: string;
  address?: string;
  gstin?: string;
}

interface PaymentType {
  _id?: string;
  amount: number;
  date: string;
  mode?: string;
  note?: string;
}

interface ChallanItemType {
  _id?: string;
  name: string;
  hsnSac?: string;
  quantity: number;
  rate: number;
  gstRate?: number;
  amount: number;
  gstAmount?: number;
  warranty?: string;
}

interface ChallanType {
  _id: string;
  challanNumber: string;
  date: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  items?: ChallanItemType[];
  payments?: PaymentType[];
}

type AlertType = 'success' | 'error';

const money = (value?: number) =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value?: string) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-IN');
};

function Client() {
  const navigation = useNavigation<any>();

  const [clients, setClients] = useState<ClientType[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');

  // Selected client and that client's challan history
  const [selectedClient, setSelectedClient] = useState<ClientType | null>(null);
  const [clientChallans, setClientChallans] = useState<ChallanType[]>([]);
  const [challanSummary, setChallanSummary] = useState({
    totalChallans: 0,
    totalAmount: 0,
    paidAmount: 0,
    pendingAmount: 0,
  });
  const [challansLoading, setChallansLoading] = useState(false);
  const [expandedChallanId, setExpandedChallanId] = useState<string | null>(
    null,
  );

  // Custom alert states
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<AlertType>('error');
  const [alertButtonText, setAlertButtonText] = useState('Got it');
  const [alertCancelText, setAlertCancelText] = useState<string | undefined>();
  const [alertCallback, setAlertCallback] = useState<() => void>(() => {});

  const showAppAlert = (
    title: string,
    message: string,
    type: AlertType = 'error',
    buttonText = 'Got it',
    callback?: () => void,
    cancelText?: string,
  ) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertType(type);
    setAlertButtonText(buttonText);
    setAlertCallback(() => callback || (() => {}));
    setAlertCancelText(cancelText);
    setAlertVisible(true);
  };

  const closeAppAlert = () => {
    setAlertVisible(false);
    setAlertCancelText(undefined);
  };

  const handleAlertPress = () => {
    const callback = alertCallback;
    closeAppAlert();
    callback();
  };

  useFocusEffect(
  useCallback(() => {
    const backAction = () => {
      // If challan history is open, return to client list first
      if (selectedClient) {
        setSelectedClient(null);
        setClientChallans([]);
        setExpandedChallanId(null);
        return true;
      }

      // If client form is open, close the form first
      if (showForm) {
        resetForm();
        return true;
      }

      // Otherwise, return to Dashboard
      navigation.navigate('Dashboard');
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );

    return () => backHandler.remove();
  }, [navigation, selectedClient, showForm]),
);

  const resetForm = () => {
    setName('');
    setMobile('');
    setEmail('');
    setAddress('');
    setGstin('');
    setEditingId(null);
    setShowForm(false);
  };

  const getClients = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        showAppAlert('Login Required', 'Please login again.');
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        return;
      }

      const response = await fetch(`${API_URL}/api/clients`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load clients');
      }

      setClients(Array.isArray(data) ? data : data.clients || []);
    } catch (error: any) {
      showAppAlert('Error', error.message || 'Unable to load clients');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      getClients();
    }, []),
  );

  const openClientChallans = async (client: ClientType) => {
    setSelectedClient(client);
    setClientChallans([]);
    setExpandedChallanId(null);

    try {
      setChallansLoading(true);
      const token = await AsyncStorage.getItem('token');

      if (!token) {
        throw new Error('Please login again.');
      }

      const response = await fetch(
        `${API_URL}/api/challans/client/${client._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load this client challans');
      }

      setClientChallans(Array.isArray(data.challans) ? data.challans : []);
      setChallanSummary({
        totalChallans: Number(data.totalChallans || 0),
        totalAmount: Number(data.totalAmount || 0),
        paidAmount: Number(data.paidAmount || 0),
        pendingAmount: Number(data.pendingAmount || 0),
      });
    } catch (error: any) {
      showAppAlert(
        'Error',
        error.message || 'Unable to load challans for this client',
      );
    } finally {
      setChallansLoading(false);
    }
  };

  const saveClient = async () => {
    if (!name.trim() || !mobile.trim()) {
      showAppAlert(
        'Missing Information',
        'Enter client name and mobile number.',
      );
      return;
    }

    if (!/^\d{10}$/.test(mobile.trim())) {
      showAppAlert('Invalid Number', 'Enter a valid 10-digit mobile number.');
      return;
    }

    const wasEditing = Boolean(editingId);

    try {
      setSaving(true);
      const token = await AsyncStorage.getItem('token');
      if (!token) throw new Error('Please login again.');

      const url = editingId
        ? `${API_URL}/api/clients/${editingId}`
        : `${API_URL}/api/clients`;

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          address: address.trim(),
          gstin: gstin.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Unable to save client');
      }

      resetForm();
      await getClients();
      showAppAlert(
        'Success',
        wasEditing
          ? 'Client updated successfully.'
          : 'Client added successfully.',
        'success',
      );
    } catch (error: any) {
      showAppAlert('Error', error.message || 'Unable to save client');
    } finally {
      setSaving(false);
    }
  };

  const editClient = (client: ClientType) => {
    setEditingId(client._id);
    setName(client.name || '');
    setMobile(client.mobile || '');
    setEmail(client.email || '');
    setAddress(client.address || '');
    setGstin(client.gstin || '');
    setShowForm(true);
    setSelectedClient(null);
  };

  const deleteClient = (id: string) => {
    showAppAlert(
      'Delete Client',
      'Are you sure you want to delete this client?',
      'error',
      'Delete',
      () => confirmDeleteClient(id),
      'Cancel',
    );
  };

  const confirmDeleteClient = async (id: string) => {
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem('token');
      if (!token) throw new Error('Please login again.');

      const response = await fetch(`${API_URL}/api/clients/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete client');
      }

      if (selectedClient?._id === id) {
        setSelectedClient(null);
        setClientChallans([]);
      }

      await getClients();
      showAppAlert('Success', 'Client deleted successfully.', 'success');
    } catch (error: any) {
      showAppAlert('Error', error.message || 'Unable to delete client');
    } finally {
      setSaving(false);
    }
  };

  const filteredClients = clients.filter(client => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      String(client.name || '')
        .toLowerCase()
        .includes(query) || String(client.mobile || '').includes(query)
    );
  });

  const renderClientList = () => (
    <>
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>My Clients</Text>
          <Text style={styles.subtitle}>Manage your business customers</Text>
        </View>
        <View style={styles.countBox}>
          <Text style={styles.count}>{clients.length}</Text>
          <Text style={styles.countLabel}>Clients</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => {
          if (showForm) resetForm();
          else setShowForm(true);
        }}
      >
        <Text style={styles.addButtonText}>
          {showForm ? '✕  Close Form' : '+  Add New Client'}
        </Text>
      </TouchableOpacity>

      {/* Search bar directly below Add New Client */}
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by client name or mobile..."
          placeholderTextColor="#6B7280"
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Text style={styles.clearSearch}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {showForm && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {editingId ? 'Edit Client' : 'New Client'}
          </Text>

          <Text style={styles.label}>Client Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter client name"
            placeholderTextColor="#6B7280"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Mobile Number *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter 10-digit mobile number"
            placeholderTextColor="#6B7280"
            keyboardType="phone-pad"
            maxLength={10}
            value={mobile}
            onChangeText={setMobile}
          />

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter email address"
            placeholderTextColor="#6B7280"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Address</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Enter client address"
            placeholderTextColor="#6B7280"
            multiline
            value={address}
            onChangeText={setAddress}
          />

          <Text style={styles.label}>GSTIN</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter GSTIN (optional)"
            placeholderTextColor="#6B7280"
            autoCapitalize="characters"
            value={gstin}
            onChangeText={setGstin}
            maxLength={15}
          />

          <TouchableOpacity
            style={[styles.saveButton, saving && { opacity: 0.6 }]}
            onPress={saveClient}
            disabled={saving}
          >
            <Text style={styles.saveButtonText}>
              {saving
                ? 'Saving...'
                : editingId
                ? 'Update Client'
                : 'Save Client'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>All Clients</Text>
        <TouchableOpacity onPress={getClients}>
          <Text style={styles.refreshText}>↻ Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#A78BFA" />
      ) : filteredClients.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>♙</Text>
          <Text style={styles.emptyTitle}>
            {searchQuery ? 'No Matching Clients' : 'No Clients Yet'}
          </Text>
          <Text style={styles.emptyText}>
            {searchQuery
              ? 'Try another client name or mobile number.'
              : 'Add your first client to get started.'}
          </Text>
        </View>
      ) : (
        filteredClients.map(client => (
          <View key={client._id} style={styles.clientCard}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.clientTop}
              onPress={() => openClientChallans(client)}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {client.name?.charAt(0)?.toUpperCase() || 'C'}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.clientName}>{client.name}</Text>
                <Text style={styles.clientMobile}>☎ {client.mobile}</Text>
                <Text style={styles.viewHint}>Tap to view challans ›</Text>
              </View>
            </TouchableOpacity>

            {client.email ? (
              <Text style={styles.clientDetail}>✉ {client.email}</Text>
            ) : null}
            {client.address ? (
              <Text style={styles.clientDetail}>⌖ {client.address}</Text>
            ) : null}
            {client.gstin ? (
              <Text style={styles.clientDetail}>GSTIN: {client.gstin}</Text>
            ) : null}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.viewButton}
                onPress={() => openClientChallans(client)}
              >
                <Text style={styles.viewButtonText}>View Challans</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => editClient(client)}
              >
                <Text style={styles.editText}>✎ Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteClient(client._id)}
                disabled={saving}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </>
  );

  const renderClientChallanHistory = () => (
    <>
     

      <View style={styles.clientInfoCard}>
        <Text style={styles.clientInfoName}>{selectedClient?.name}</Text>
        <Text style={styles.clientMobile}>☎ {selectedClient?.mobile}</Text>
        {!!selectedClient?.email && (
          <Text style={styles.clientDetail}>✉ {selectedClient.email}</Text>
        )}
        {!!selectedClient?.address && (
          <Text style={styles.clientDetail}>⌖ {selectedClient.address}</Text>
        )}
      </View>

      {challansLoading ? (
        <ActivityIndicator
          size="large"
          color="#A78BFA"
          style={{ marginTop: 30 }}
        />
      ) : (
        <>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Challans</Text>
              <Text style={styles.summaryValue}>
                {challanSummary.totalChallans}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Amount</Text>
              <Text style={styles.summaryValue}>
                {money(challanSummary.totalAmount)}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Paid</Text>
              <Text style={[styles.summaryValue, { color: '#34D399' }]}>
                {money(challanSummary.paidAmount)}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Pending</Text>
              <Text style={[styles.summaryValue, { color: '#FCA5A5' }]}>
                {money(challanSummary.pendingAmount)}
              </Text>
            </View>
          </View>

          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>All Challans</Text>
            <TouchableOpacity
              onPress={() =>
                selectedClient && openClientChallans(selectedClient)
              }
            >
              <Text style={styles.refreshText}>↻ Refresh</Text>
            </TouchableOpacity>
          </View>

          {clientChallans.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>▤</Text>
              <Text style={styles.emptyTitle}>No Challans Yet</Text>
              <Text style={styles.emptyText}>
                No challans have been created for this client.
              </Text>
            </View>
          ) : (
            clientChallans.map(challan => {
              const expanded = expandedChallanId === challan._id;
              return (
                <View key={challan._id} style={styles.challanCard}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() =>
                      setExpandedChallanId(expanded ? null : challan._id)
                    }
                  >
                    <View style={styles.challanTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.challanNumber}>
                          {challan.challanNumber || 'Challan'}
                        </Text>
                        <Text style={styles.challanDate}>
                          Date: {formatDate(challan.date)}
                        </Text>
                      </View>
                      <Text style={styles.expandText}>
                        {expanded ? 'Hide ▲' : 'Details ▼'}
                      </Text>
                    </View>
                    <View style={styles.challanAmounts}>
                      <View style={styles.amountCell}>
                        <Text style={styles.amountLabel}>Total</Text>
                        <Text style={styles.amountValue}>
                          {money(challan.totalAmount)}
                        </Text>
                      </View>
                      <View style={styles.amountCell}>
                        <Text style={styles.amountLabel}>Paid</Text>
                        <Text
                          style={[styles.amountValue, { color: '#34D399' }]}
                        >
                          {money(challan.paidAmount)}
                        </Text>
                      </View>
                      <View style={styles.amountCell}>
                        <Text style={styles.amountLabel}>Pending</Text>
                        <Text
                          style={[styles.amountValue, { color: '#FCA5A5' }]}
                        >
                          {money(challan.pendingAmount)}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  {expanded && (
                    <View style={styles.challanExpanded}>
                      <Text style={styles.sectionTitle}>Items</Text>
                      {challan.items?.length ? (
                        challan.items.map((item, index) => (
                          <View
                            key={item._id || index}
                            style={styles.historyRow}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={styles.historyMain}>
                                {item.name}
                              </Text>
                              <Text style={styles.historySub}>
                                Qty: {item.quantity} × {money(item.rate)}
                                {item.gstRate ? ` · GST ${item.gstRate}%` : ''}
                              </Text>
                            </View>
                            <Text style={styles.historyAmount}>
                              {money(item.amount + (item.gstAmount || 0))}
                            </Text>
                          </View>
                        ))
                      ) : (
                        <Text style={styles.historySub}>
                          No item details available.
                        </Text>
                      )}

                      <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
                        Payment History
                      </Text>
                      {challan.payments?.length ? (
                        challan.payments.map((payment, index) => (
                          <View
                            key={payment._id || index}
                            style={styles.historyRow}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={styles.historyMain}>
                                {payment.mode || 'Cash'}
                              </Text>
                              <Text style={styles.historySub}>
                                {formatDate(payment.date)}
                                {payment.note ? ` · ${payment.note}` : ''}
                              </Text>
                            </View>
                            <Text
                              style={[
                                styles.historyAmount,
                                { color: '#34D399' },
                              ]}
                            >
                              {money(payment.amount)}
                            </Text>
                          </View>
                        ))
                      ) : (
                        <Text style={styles.historySub}>
                          No payments recorded yet.
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })
          )}
        </>
      )}
    </>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBar}>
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
            <Text style={styles.topTitle}>SomuBook</Text>
            <View style={{ width: 42 }} />
          </View>

          {selectedClient ? renderClientChallanHistory() : renderClientList()}
        </ScrollView>
      </KeyboardAvoidingView>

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
}

export default Client;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080B16' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom:-5,
  },

  logoImage: {
    width: 50,
    height: 50,
    // alignSelf: 'center',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: '#FFFFFF', fontSize: 30, lineHeight: 34 },
  topTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  heading: { color: '#FFFFFF', fontSize: 25, fontWeight: 'bold' },
  subtitle: { color: '#9CA3AF', fontSize: 13, marginTop: 5 },
  countBox: {
    backgroundColor: '#111827',
    borderColor: '#293044',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    minWidth: 65,
  },
  count: { color: '#A78BFA', fontSize: 22, fontWeight: 'bold' },
  countLabel: { color: '#9CA3AF', fontSize: 11 },
  addButton: {
    backgroundColor: '#7C3AED',
    padding: 16,
    borderRadius: 13,
    alignItems: 'center',
    marginBottom: 13,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  searchBox: {
    height: 54,
    backgroundColor: '#111827',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#293044',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 22,
  },
  searchIcon: { color: '#A78BFA', fontSize: 25, marginRight: 10 },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: 14, paddingVertical: 0 },
  clearSearch: { color: '#A78BFA', fontSize: 18, paddingLeft: 10 },
  card: {
    backgroundColor: '#111827',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#293044',
    padding: 20,
    marginBottom: 25,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 22,
  },
  label: { color: '#E5E7EB', fontSize: 13, fontWeight: '600', marginBottom: 9 },
  input: {
    height: 52,
    backgroundColor: '#080B16',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 12,
    paddingHorizontal: 14,
    color: '#FFFFFF',
    marginBottom: 19,
    fontSize: 14,
  },
  multiline: { height: 85, textAlignVertical: 'top', paddingTop: 14 },
  saveButton: {
    backgroundColor: '#7C3AED',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  cancelButton: { padding: 14, alignItems: 'center' },
  cancelText: { color: '#9CA3AF', fontWeight: '600' },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 2,
  },
  listTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: 'bold' },
  refreshText: { color: '#A78BFA', fontWeight: '600' },
  emptyCard: {
    backgroundColor: '#111827',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#293044',
    padding: 35,
    alignItems: 'center',
  },
  emptyIcon: { fontSize: 40, color: '#A78BFA', marginBottom: 12 },
  emptyTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  clientCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 18,
    padding: 17,
    marginBottom: 14,
  },
  clientTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  avatarText: { color: '#FFFFFF', fontSize: 21, fontWeight: 'bold' },
  clientName: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  clientMobile: { color: '#A78BFA', fontSize: 13, marginTop: 5 },
  viewHint: { color: '#9CA3AF', fontSize: 11, marginTop: 5 },
  clientDetail: { color: '#9CA3AF', fontSize: 13, marginBottom: 7 },
  actionRow: {
    flexDirection: 'row',
    marginTop: 13,
    borderTopWidth: 1,
    borderTopColor: '#293044',
    paddingTop: 13,
    gap: 7,
  },
  viewButton: {
    flex: 1.2,
    backgroundColor: '#292044',
    padding: 11,
    borderRadius: 9,
    alignItems: 'center',
  },
  viewButtonText: { color: '#C4B5FD', fontWeight: 'bold', fontSize: 12 },
  editButton: {
    flex: 0.8,
    backgroundColor: '#292044',
    padding: 11,
    borderRadius: 9,
    alignItems: 'center',
  },
  editText: { color: '#C4B5FD', fontWeight: 'bold', fontSize: 12 },
  deleteButton: {
    flex: 0.8,
    backgroundColor: '#351D2B',
    padding: 11,
    borderRadius: 9,
    alignItems: 'center',
  },
  deleteText: { color: '#FCA5A5', fontWeight: 'bold', fontSize: 12 },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  clientInfoCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 16,
    padding: 17,
    marginBottom: 15,
  },
  clientInfoName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 3,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 22,
  },
  summaryCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 13,
    padding: 13,
  },
  summaryLabel: { color: '#9CA3AF', fontSize: 12, marginBottom: 7 },
  summaryValue: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  challanCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 16,
    padding: 16,
    marginBottom: 13,
  },
  challanTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  challanNumber: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  challanDate: { color: '#9CA3AF', fontSize: 12, marginTop: 5 },
  expandText: { color: '#A78BFA', fontSize: 12, fontWeight: 'bold' },
  challanAmounts: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#293044',
    paddingTop: 13,
  },
  amountCell: { flex: 1 },
  amountLabel: { color: '#9CA3AF', fontSize: 11, marginBottom: 5 },
  amountValue: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
  challanExpanded: {
    borderTopWidth: 1,
    borderTopColor: '#293044',
    marginTop: 15,
    paddingTop: 14,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#252D40',
  },
  historyMain: { color: '#E5E7EB', fontSize: 13, fontWeight: '600' },
  historySub: { color: '#9CA3AF', fontSize: 11, marginTop: 4 },
  historyAmount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});
