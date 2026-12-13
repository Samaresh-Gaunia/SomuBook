import React, {useCallback, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Alert,
  BackHandler,
  Image,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';
import {API_URL} from '../config/api';

type ClientType = {
  _id: string;
  name: string;
  mobile: string;
};

type ChallanType = {
  _id: string;
  challanNumber: string;
  date: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  client?: ClientType | string;
};

const Challan = () => {
  const navigation = useNavigation<any>();

  const [clients, setClients] = useState<ClientType[]>([]);
  const [challans, setChallans] = useState<ChallanType[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const getToken = async () => {
    const token = await AsyncStorage.getItem('token');

    if (!token) {
      throw new Error('Please login again.');
    }

    return token;
  };

  const loadData = async () => {
    try {
      setLoading(true);

      const token = await getToken();

      const [clientResponse, challanResponse] = await Promise.all([
        fetch(`${API_URL}/api/clients`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        fetch(`${API_URL}/api/challans`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      const clientData = await clientResponse.json();
      const challanData = await challanResponse.json();

      if (!clientResponse.ok) {
        throw new Error(clientData.message || 'Unable to load clients.');
      }

      if (!challanResponse.ok) {
        throw new Error(challanData.message || 'Unable to load challans.');
      }

      setClients(
        Array.isArray(clientData)
          ? clientData
          : clientData.clients || [],
      );

      setChallans(
        Array.isArray(challanData)
          ? challanData
          : challanData.challans || [],
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Unable to load data.');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          navigation.navigate('Dashboard');
          return true;
        },
      );

      return () => subscription.remove();
    }, [navigation]),
  );

  const getClient = (challan: ChallanType) => {
    if (challan.client && typeof challan.client === 'object') {
      return challan.client;
    }

    return clients.find(
      client => client._id === challan.client,
    );
  };

  const formatMoney = (amount: number) => {
    return `₹${Number(amount || 0).toFixed(2)}`;
  };

  const filteredClients = clients
    .filter(client => {
      const query = search.trim().toLowerCase();

      return (
        !query ||
        client.name.toLowerCase().includes(query) ||
        String(client.mobile).includes(query)
      );
    })
    .slice(0, 3);

  const filteredChallans = challans.filter(challan => {
    const client = getClient(challan);
    const query = search.trim().toLowerCase();

    return (
      !query ||
      challan.challanNumber.toLowerCase().includes(query) ||
      (client?.name || '').toLowerCase().includes(query) ||
      String(client?.mobile || '').includes(query)
    );
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled">

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() =>navigation.navigate('Dashboard')}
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

          <View style={{width: 42}} />
        </View>

        <Text style={styles.title}>My Challans</Text>

        <Text style={styles.subtitle}>
          Create and manage your business challans
        </Text>

        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate('CreateChallan')}>
          <Text style={styles.createButtonText}>
            + Create New Challan
          </Text>
        </TouchableOpacity>

        <TextInput
          style={styles.searchInput}
          placeholder="Search challans..."
          placeholderTextColor="#777"
          value={search}
          onChangeText={setSearch}
        />

      <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>All Challans</Text>

          <TouchableOpacity onPress={loadData}>
            <Text style={styles.refreshText}>↻ Refresh</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator
            color="#A78BFA"
            size="large"
            style={{marginTop: 25}}
          />
        ) : filteredChallans.length === 0 ? (
          <Text style={styles.emptyText}>
            No challans found.
          </Text>
        ) : (
          filteredChallans.map(challan => {
            const client = getClient(challan);

            return (
              <TouchableOpacity
                key={challan._id}
                style={styles.challanCard}
                onPress={() =>
                  navigation.navigate('ChallanDetails', {
                    challanId: challan._id,
                  })
                }>

                <View style={styles.cardHeader}>
                  <View style={{flex: 1}}>
                    <Text style={styles.challanNumber}>
                      {challan.challanNumber}
                    </Text>

                    <Text style={styles.mutedText}>
                      {client?.name || 'Client'}
                    </Text>

                    <Text style={styles.mutedText}>
                      {client?.mobile || ''}
                    </Text>
                  </View>

                  <Text style={styles.totalAmount}>
                    {formatMoney(challan.totalAmount)}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.amountRow}>
                  <Text style={styles.paidText}>
                    Paid: {formatMoney(challan.paidAmount)}
                  </Text>

                  <Text style={styles.pendingText}>
                    Due: {formatMoney(challan.pendingAmount)}
                  </Text>
                </View>

                <Text style={styles.viewText}>
                  View Details →
                </Text>
              </TouchableOpacity>
            );
          })
        )}

      </ScrollView>
    </SafeAreaView>
  );
};

export default Challan;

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
    marginBottom:-5,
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

  createButton: {
    backgroundColor: '#7C3AED',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 18,
  },

  createButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },

  searchInput: {
    height: 50,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 12,
    paddingHorizontal: 14,
    color: '#fff',
    marginBottom: 18,
  },

  sectionTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  clientCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    padding: 13,
    borderRadius: 10,
    marginBottom: 8,
  },

  clientName: {
    color: '#fff',
    fontWeight: 'bold',
  },

  mutedText: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 5,
  },

  divider: {
    height: 1,
    backgroundColor: '#293044',
    marginVertical: 14,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  refreshText: {
    color: '#C4B5FD',
    fontWeight: 'bold',
  },

  emptyText: {
    color: '#9CA3AF',
    textAlign: 'center',
    padding: 20,
  },

  challanCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#293044',
    borderRadius: 16,
    padding: 16,
    marginBottom: 13,
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  challanNumber: {
    color: '#A78BFA',
    fontSize: 16,
    fontWeight: 'bold',
  },

  totalAmount: {
    color: '#fff',
    fontWeight: 'bold',
  },

  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  paidText: {
    color: '#86EFAC',
    fontWeight: '600',
  },

  pendingText: {
    color: '#FCA5A5',
    fontWeight: '600',
  },

  viewText: {
    color: '#A78BFA',
    textAlign: 'right',
    marginTop: 12,
    fontSize: 12,
  },
});