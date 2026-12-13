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
  Share,
  Linking,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';

import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';

import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_URL } from '../config/api';
import ShowAppAlert from './ShowAppAlert';

// ================= TYPES =================

type ClientType = {
  _id: string;
  name: string;
  mobile: string;
};

type ItemType = {
  _id?: string;
  name: string;
  hsnSac?: string;
  warranty?: string;
  quantity: number;
  rate: number;
  gstRate: number;
  amount?: number;
  gstAmount?: number;
};

type PaymentType = {
  _id: string;
  amount: number;
  date: string;
  mode?: string;
  note?: string;
};

type ChallanType = {
  _id: string;
  challanNumber: string;
  date: string;
  client?: ClientType | string;
  items: ItemType[];
  subtotal: number;
  totalGst: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  payments: PaymentType[];
};

// ================= DATE HELPERS =================

// Get today's local date in YYYY-MM-DD format.
const getTodayDate = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

// Convert payment date into YYYY-MM-DD format.
const getDateForInput = (date?: string) => {
  if (!date) {
    return getTodayDate();
  }

  // Preserve an existing date-only value.
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return getTodayDate();
  }

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
  const day = String(parsedDate.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

// Convert YYYY-MM-DD into a local Date object.
const getPickerDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);

  const result = new Date(year, month - 1, day);

  return Number.isNaN(result.getTime()) ? new Date() : result;
};

// ================= MAIN COMPONENT =================

const ChallanDetails = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const challanId = route.params?.challanId;

  const [challan, setChallan] = useState<ChallanType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ================= ITEM FORM =================

  const [showItemForm, setShowItemForm] = useState(false);
  const [itemName, setItemName] = useState('');
  const [hsnSac, setHsnSac] = useState('');
  const [warranty, setWarranty] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [rate, setRate] = useState('');
  const [gstRate, setGstRate] = useState('0');

  // ================= PAYMENT FORM =================

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);

  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayDate());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [paymentMode, setPaymentMode] = useState('Cash');
  const [paymentNote, setPaymentNote] = useState('');

  // ================= CUSTOM ALERT =================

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

  // ================= AUTHENTICATION =================

  const getToken = async () => {
    const token = await AsyncStorage.getItem('token');

    if (!token) {
      throw new Error('Please login again.');
    }

    return token;
  };

  // ================= LOAD CHALLAN =================

  const loadChallan = async (showLoader = true) => {
    if (!challanId) {
      showAppAlert('Error', 'Challan ID is missing.', 'error', 'Go Back', () =>
        navigation.goBack(),
      );

      return;
    }

    try {
      if (showLoader) {
        setLoading(true);
      }

      const token = await getToken();

      const response = await fetch(`${API_URL}/api/challans/${challanId}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load challan.');
      }

      setChallan(data.challan || data);
    } catch (error: any) {
      showAppAlert(
        'Error',
        error.message || 'Unable to load challan.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadChallan();
    }, [challanId]),
  );

  // ================= HARDWARE BACK BUTTON =================

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (alertVisible) {
            closeAppAlert();
            return true;
          }

          if (showDatePicker) {
            setShowDatePicker(false);
            return true;
          }

          if (showPaymentForm) {
            resetPaymentForm();
            return true;
          }

          if (showItemForm) {
            setShowItemForm(false);
            return true;
          }

          navigation.goBack();
          return true;
        },
      );

      return () => subscription.remove();
    }, [
      navigation,
      alertVisible,
      showDatePicker,
      showPaymentForm,
      showItemForm,
    ]),
  );

  // ================= COMMON FUNCTIONS =================

  const formatMoney = (amount: number) => {
    return `₹${Number(amount || 0).toFixed(2)}`;
  };

  const formatDate = (date: string) => {
    if (!date) {
      return '-';
    }

    return new Date(date).toLocaleDateString('en-IN');
  };

  const getClient = () => {
    if (!challan?.client || typeof challan.client !== 'object') {
      return null;
    }

    return challan.client;
  };

  // ================= RESET ITEM FORM =================

  const resetItemForm = () => {
    setItemName('');
    setHsnSac('');
    setWarranty('');
    setQuantity('1');
    setRate('');
    setGstRate('0');
    setShowItemForm(false);
  };

  // ================= ADD ITEM =================

  const addItem = async () => {
    const qty = Number(quantity);
    const itemRate = Number(rate);
    const gst = Number(gstRate);

    if (!itemName.trim()) {
      showAppAlert('Missing Item', 'Please enter item name.', 'warning');
      return;
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      showAppAlert(
        'Invalid Quantity',
        'Please enter a valid quantity.',
        'warning',
      );
      return;
    }

    if (rate.trim() === '' || !Number.isFinite(itemRate) || itemRate < 0) {
      showAppAlert(
        'Invalid Rate',
        'Please enter a valid item rate.',
        'warning',
      );
      return;
    }

    if (!Number.isFinite(gst) || gst < 0 || gst > 100) {
      showAppAlert('Invalid GST', 'GST must be between 0 and 100.', 'warning');
      return;
    }

    try {
      setSaving(true);

      const token = await getToken();

      const response = await fetch(
        `${API_URL}/api/challans/${challanId}/items`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: itemName.trim(),
            hsnSac: hsnSac.trim(),
            warranty: warranty.trim(),
            quantity: qty,
            rate: itemRate,
            gstRate: gst,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to add item.');
      }

      const updated = data.challan || data;

      if (updated._id) {
        setChallan(updated);
      } else {
        await loadChallan(false);
      }

      resetItemForm();

      showAppAlert('Success', 'New item added successfully.', 'success');
    } catch (error: any) {
      showAppAlert(
        'Add Item Failed',
        error.message || 'Unable to add item.',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  // ================= RESET PAYMENT FORM =================

  const resetPaymentForm = () => {
    setPaymentAmount('');
    setPaymentDate(getTodayDate());
    setPaymentMode('Cash');
    setPaymentNote('');
    setEditingPaymentId(null);
    setShowDatePicker(false);
    setShowPaymentForm(false);
  };

  // ================= EDIT PAYMENT =================

  const startEditPayment = (payment: PaymentType) => {
    setEditingPaymentId(payment._id);
    setPaymentAmount(String(payment.amount));
    setPaymentDate(getDateForInput(payment.date));
    setPaymentMode(payment.mode || 'Cash');
    setPaymentNote(payment.note || '');
    setShowDatePicker(false);
    setShowPaymentForm(true);
  };

  // ================= SAVE PAYMENT =================

  const savePayment = async () => {
    const amount = Number(paymentAmount);

    if (
      paymentAmount.trim() === '' ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      showAppAlert(
        'Invalid Amount',
        'Please enter a valid payment amount.',
        'warning',
      );
      return;
    }

    if (!paymentDate.trim()) {
      showAppAlert('Missing Date', 'Please select payment date.', 'warning');
      return;
    }

    try {
      setSaving(true);

      const token = await getToken();

      const isEditing = Boolean(editingPaymentId);

      const url = isEditing
        ? `${API_URL}/api/challans/${challanId}/payment/${editingPaymentId}`
        : `${API_URL}/api/challans/${challanId}/payment`;

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount,
          date: paymentDate,
          mode: paymentMode,
          note: paymentNote,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save payment.');
      }

      const updated = data.challan || data;

      if (updated._id) {
        setChallan(updated);
      } else {
        await loadChallan(false);
      }

      resetPaymentForm();

      showAppAlert(
        'Success',
        isEditing
          ? 'Payment updated successfully.'
          : 'Payment added successfully.',
        'success',
      );
    } catch (error: any) {
      showAppAlert(
        'Payment Error',
        error.message || 'Unable to save payment.',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  // ================= SHARE MESSAGE =================

  const getShareMessage = () => {
    if (!challan) {
      return '';
    }

    const client = getClient();

    const itemLines = (challan.items || [])
      .map((item, index) => {
        const amount =
          item.amount !== undefined ? item.amount : item.quantity * item.rate;

        const gstAmount =
          item.gstAmount !== undefined
            ? item.gstAmount
            : (amount * item.gstRate) / 100;

        return (
          `${index + 1}. ${item.name}\n` +
          `Qty: ${item.quantity}\n` +
          `Rate: ${formatMoney(item.rate)}\n` +
          `GST: ${item.gstRate}%\n` +
          `Amount: ${formatMoney(amount + gstAmount)}`
        );
      })
      .join('\n\n');

    return (
      `Hello ${client?.name || 'Client'},\n\n` +
      `Your Challan details are as follows:\n\n` +
      `Challan No: ${challan.challanNumber}\n\n` +
      `Total Amount: ${formatMoney(challan.totalAmount)}\n` +
      `Paid Amount: ${formatMoney(challan.paidAmount)}\n` +
      `Due Amount: ${formatMoney(challan.pendingAmount)}\n\n` +
      `Thank you for your business!\n\n` +
      `Regards,\n` +
      `Somubook Invoice & Book\n` +
      `Challan Date: ${formatDate(challan.date)}\n` +
      `Last Payment Date: ${
        challan.payments?.length
          ? formatDate(challan.payments[challan.payments.length - 1].date)
          : 'N/A'
      }`
    );
  };

  // ================= GENERAL SHARE =================

  const shareChallan = async () => {
    try {
      await Share.share({
        message: getShareMessage(),
        title: 'Challan Details',
      });
    } catch (error: any) {
      showAppAlert(
        'Share Error',
        error.message || 'Unable to share challan.',
        'error',
      );
    }
  };

  // ================= WHATSAPP SHARE =================

  const shareWhatsApp = async () => {
    const client = getClient();

    if (!client?.mobile) {
      showAppAlert(
        'Mobile Number Missing',
        'Client mobile number was not found.',
        'error',
      );
      return;
    }

    let mobile = client.mobile.replace(/\D/g, '');

    if (mobile.length === 10) {
      mobile = `91${mobile}`;
    }

    const message = getShareMessage();

    const appUrl =
      `whatsapp://send?phone=${mobile}` +
      `&text=${encodeURIComponent(message)}`;

    const webUrl =
      `https://api.whatsapp.com/send?phone=${mobile}` +
      `&text=${encodeURIComponent(message)}`;

    try {
      await Linking.openURL(appUrl);
    } catch {
      try {
        await Linking.openURL(webUrl);
      } catch {
        showAppAlert(
          'Unable to Open WhatsApp',
          'WhatsApp could not be opened. Please install or update WhatsApp, or use More Share Options.',
          'error',
        );
      }
    }
  };

  // ================= SMS SHARE =================

  const shareSMS = async () => {
    const client = getClient();

    if (!client?.mobile) {
      showAppAlert(
        'Mobile Number Missing',
        'Client mobile number was not found.',
        'error',
      );
      return;
    }

    const separator = Platform.OS === 'ios' ? '&' : '?';

    const url =
      `sms:${client.mobile}${separator}body=` +
      encodeURIComponent(getShareMessage());

    try {
      await Linking.openURL(url);
    } catch {
      showAppAlert('SMS Error', 'Unable to open the SMS application.', 'error');
    }
  };

  // ================= LOADING SCREEN =================

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />

        <ActivityIndicator color="#A78BFA" size="large" style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  // ================= CHALLAN NOT FOUND =================

  if (!challan) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />

        <Text style={styles.emptyText}>Challan not found.</Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>

        <ShowAppAlert
          visible={alertVisible}
          title={alertTitle}
          message={alertMessage}
          buttonText={alertButtonText}
          cancelText={alertCancelText}
          onPress={handleAlertPress}
          onCancel={closeAppAlert}
          onClose={closeAppAlert}
        />
      </SafeAreaView>
    );
  }

  const client = getClient();

  // ================= MAIN UI =================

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

            <Text style={styles.headerTitle}>Challan Details</Text>

            <View style={{ width: 42 }} />
          </View>

          {/* CHALLAN DETAILS */}

          <View style={styles.card}>
            <Text style={styles.challanNumber}>{challan.challanNumber}</Text>

            <Text style={styles.mutedText}>
              Challan Date: {formatDate(challan.date)}
            </Text>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Client Details</Text>

            <Text style={styles.clientName}>{client?.name || 'Client'}</Text>

            <Text style={styles.mutedText}>
              Mobile: {client?.mobile || '-'}
            </Text>
          </View>

          {/* ITEMS */}

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Items</Text>

              <TouchableOpacity
                style={styles.smallButton}
                onPress={() => setShowItemForm(!showItemForm)}
              >
                <Text style={styles.smallButtonText}>
                  {showItemForm ? 'Close' : '+ Add Item'}
                </Text>
              </TouchableOpacity>
            </View>

            {(challan.items || []).map((item, index) => {
              const amount =
                item.amount !== undefined
                  ? item.amount
                  : item.quantity * item.rate;

              const gstAmount =
                item.gstAmount !== undefined
                  ? item.gstAmount
                  : (amount * item.gstRate) / 100;

              return (
                <View key={item._id || index} style={styles.itemCard}>
                  <Text style={styles.itemName}>
                    {index + 1}. {item.name}
                  </Text>

                  {/* <Text style={styles.mutedText}>
                    HSN/SAC: {item.hsnSac || '-'}
                  </Text> */}

                  <Text style={styles.mutedText}>
                    Qty: {item.quantity} × {formatMoney(item.rate)}
                  </Text>

                  <Text style={styles.mutedText}>GST: {item.gstRate}%</Text>

                  <Text style={styles.itemAmount}>
                    Amount: {formatMoney(amount + gstAmount)}
                  </Text>
                </View>
              );
            })}

            {/* ADD ITEM FORM */}

            {showItemForm && (
              <View style={styles.formBox}>
                <Text style={styles.sectionTitle}>Add New Item</Text>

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
                    <Text style={styles.label}>Quantity</Text>

                    <TextInput
                      style={styles.input}
                      keyboardType="decimal-pad"
                      value={quantity}
                      onChangeText={setQuantity}
                    />
                  </View>

                  <View style={styles.half}>
                    <Text style={styles.label}>Rate (₹)</Text>

                    <TextInput
                      style={styles.input}
                      placeholder="0"
                      placeholderTextColor="#777"
                      keyboardType="decimal-pad"
                      value={rate}
                      onChangeText={setRate}
                    />
                  </View>
                </View>

                <Text style={styles.label}>GST (%)</Text>

                <TextInput
                  style={styles.input}
                  keyboardType="decimal-pad"
                  value={gstRate}
                  onChangeText={setGstRate}
                />

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={addItem}
                  disabled={saving}
                >
                  <Text style={styles.buttonText}>
                    {saving ? 'Adding...' : 'Save New Item'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* PAYMENT SUMMARY */}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Payment Summary</Text>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>

              <Text style={styles.totalValue}>
                {formatMoney(challan.subtotal)}
              </Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total GST</Text>

              <Text style={styles.totalValue}>
                {formatMoney(challan.totalGst)}
              </Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.grandTotalLabel}>Grand Total</Text>

              <Text style={styles.grandTotalValue}>
                {formatMoney(challan.totalAmount)}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.paidLabel}>Paid Amount</Text>

              <Text style={styles.paidValue}>
                {formatMoney(challan.paidAmount)}
              </Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.pendingLabel}>Pending Amount</Text>

              <Text style={styles.pendingValue}>
                {formatMoney(challan.pendingAmount)}
              </Text>
            </View>
          </View>

          {/* PAYMENT HISTORY */}

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Payment History</Text>

              <TouchableOpacity
                style={styles.smallButton}
                onPress={() => {
                  if (showPaymentForm) {
                    resetPaymentForm();
                  } else {
                    setEditingPaymentId(null);
                    setPaymentAmount('');
                    setPaymentDate(getTodayDate());
                    setPaymentMode('Cash');
                    setPaymentNote('');
                    setShowDatePicker(false);
                    setShowPaymentForm(true);
                  }
                }}
              >
                <Text style={styles.smallButtonText}>
                  {showPaymentForm ? 'Close' : '+ Add Payment'}
                </Text>
              </TouchableOpacity>
            </View>

            {challan.payments?.length ? (
              challan.payments.map((payment, index) => (
                <View key={payment._id || index} style={styles.paymentCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.paymentAmount}>
                      {formatMoney(payment.amount)}
                    </Text>

                    <Text style={styles.mutedText}>
                      Date: {formatDate(payment.date)}
                    </Text>

                    <Text style={styles.mutedText}>
                      Mode: {payment.mode || 'Cash'}
                    </Text>

                    {!!payment.note && (
                      <Text style={styles.mutedText}>Note: {payment.note}</Text>
                    )}
                  </View>

                  <TouchableOpacity onPress={() => startEditPayment(payment)}>
                    <Text style={styles.editText}>Edit</Text>
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No payments added yet.</Text>
            )}

            {/* PAYMENT FORM */}

            {showPaymentForm && (
              <View style={styles.formBox}>
                <Text style={styles.sectionTitle}>
                  {editingPaymentId ? 'Edit Payment' : 'Add Payment'}
                </Text>

                <Text style={styles.label}>Amount (₹) *</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter payment amount"
                  placeholderTextColor="#777"
                  keyboardType="decimal-pad"
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                />

                {/* CALENDAR DATE PICKER */}

                <Text style={styles.label}>Payment Date</Text>

                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowDatePicker(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.dateText}>
                    {paymentDate || 'Select Payment Date'}
                  </Text>

                  <Text style={styles.calendarIcon}>📅</Text>
                </TouchableOpacity>

                {showDatePicker && (
                  <DateTimePicker
                    value={getPickerDate(paymentDate)}
                    mode="date"
                    display="calendar"
                    maximumDate={new Date()}
                    onChange={(event, selectedDate) => {
                      setShowDatePicker(false);

                      if (event.type === 'set' && selectedDate) {
                        const year = selectedDate.getFullYear();

                        const month = String(
                          selectedDate.getMonth() + 1,
                        ).padStart(2, '0');

                        const day = String(selectedDate.getDate()).padStart(
                          2,
                          '0',
                        );

                        setPaymentDate(`${year}-${month}-${day}`);
                      }
                    }}
                  />
                )}

                <Text style={styles.label}>Payment Mode</Text>

                <View style={styles.modeRow}>
                  {['Cash', 'UPI', 'Bank', 'Cheque'].map(mode => (
                    <TouchableOpacity
                      key={mode}
                      style={[
                        styles.modeButton,
                        paymentMode === mode && styles.modeButtonActive,
                      ]}
                      onPress={() => setPaymentMode(mode)}
                    >
                      <Text
                        style={[
                          styles.modeText,
                          paymentMode === mode && styles.modeTextActive,
                        ]}
                      >
                        {mode}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.label}>Note (Optional)</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter payment note"
                  placeholderTextColor="#777"
                  value={paymentNote}
                  onChangeText={setPaymentNote}
                />

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={savePayment}
                  disabled={saving}
                >
                  <Text style={styles.buttonText}>
                    {saving
                      ? 'Saving...'
                      : editingPaymentId
                      ? 'Update Payment'
                      : 'Save Payment'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={resetPaymentForm}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* SHARE OPTIONS */}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Share Challan</Text>

            <TouchableOpacity
              style={styles.whatsappButton}
              onPress={shareWhatsApp}
            >
              <Text style={styles.buttonText}>Share on WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.smsButton} onPress={shareSMS}>
              <Text style={styles.buttonText}>Share by SMS</Text>
            </TouchableOpacity>

            {/* <TouchableOpacity
              style={styles.shareButton}
              onPress={shareChallan}
            >
              <Text style={styles.buttonText}>
                More Share Options
              </Text>
            </TouchableOpacity> */}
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

export default ChallanDetails;

// ================= STYLES =================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B16',
  },

  scroll: {
    padding: 18,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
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
  },

  logoImage: {
    width: 50,
    height: 50,
  },

  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
  },

  challanNumber: {
    color: '#A78BFA',
    fontSize: 22,
    fontWeight: 'bold',
  },

  sectionTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 13,
  },

  clientName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },

  mutedText: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 5,
  },

  divider: {
    height: 1,
    backgroundColor: '#293044',
    marginVertical: 15,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  smallButton: {
    backgroundColor: '#292044',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    marginBottom: 10,
  },

  smallButtonText: {
    color: '#C4B5FD',
    fontWeight: 'bold',
    fontSize: 12,
  },

  itemCard: {
    backgroundColor: '#080B16',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 11,
    padding: 13,
    marginBottom: 10,
  },

  itemName: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },

  itemAmount: {
    color: '#A78BFA',
    fontWeight: 'bold',
    marginTop: 8,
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
    fontSize: 17,
  },

  paidLabel: {
    color: '#86EFAC',
    fontWeight: 'bold',
  },

  paidValue: {
    color: '#86EFAC',
    fontWeight: 'bold',
  },

  pendingLabel: {
    color: '#FCA5A5',
    fontWeight: 'bold',
  },

  pendingValue: {
    color: '#FCA5A5',
    fontWeight: 'bold',
  },

  paymentCard: {
    backgroundColor: '#080B16',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 10,
    padding: 12,
    marginBottom: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  paymentAmount: {
    color: '#86EFAC',
    fontSize: 16,
    fontWeight: 'bold',
  },

  editText: {
    color: '#A78BFA',
    fontWeight: 'bold',
    padding: 10,
  },

  emptyText: {
    color: '#9CA3AF',
    textAlign: 'center',
    padding: 15,
  },

  formBox: {
    backgroundColor: '#080B16',
    borderWidth: 1,
    borderColor: '#7C3AED',
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },

  label: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 7,
  },

  input: {
    height: 48,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 10,
    paddingHorizontal: 12,
    color: '#fff',
    marginBottom: 13,
  },

  dateInput: {
    height: 48,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  dateText: {
    color: '#FFFFFF',
    fontSize: 14,
  },

  calendarIcon: {
    fontSize: 18,
  },

  row: {
    flexDirection: 'row',
    gap: 10,
  },

  half: {
    flex: 1,
  },

  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },

  modeButton: {
    borderWidth: 1,
    borderColor: '#293044',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },

  modeButtonActive: {
    backgroundColor: '#292044',
    borderColor: '#7C3AED',
  },

  modeText: {
    color: '#9CA3AF',
    fontWeight: '600',
  },

  modeTextActive: {
    color: '#C4B5FD',
  },

  primaryButton: {
    backgroundColor: '#7C3AED',
    padding: 15,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 10,
  },

  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
  },

  cancelButton: {
    padding: 13,
    alignItems: 'center',
  },

  cancelButtonText: {
    color: '#FCA5A5',
    fontWeight: 'bold',
  },

  whatsappButton: {
    backgroundColor: '#166534',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
  },

  smsButton: {
    backgroundColor: '#1D4ED8',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
  },

  shareButton: {
    backgroundColor: '#7C3AED',
    padding: 14,
    borderRadius: 10,
  },
});
