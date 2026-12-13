import {ActivityIndicator, Text, useColorScheme, View} from 'react-native';
import {
  SafeAreaProvider
} from 'react-native-safe-area-context';

import { NavigationContainer } from '@react-navigation/native';
import AppNavigation from './src/navigator/AppNavigation';
import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  const [initialRoute, setInitialRoute] = useState<
    'SignIn' | 'Dashboard' | 'SignUp' | null
  >(null);

  useEffect(() => {
    async function checkLogin() {
      try {
        const token = await AsyncStorage.getItem('token');
        setInitialRoute(token ? 'Dashboard' : 'SignIn');
      } catch {
        setInitialRoute('SignIn');
      }
    }

    checkLogin();
  }, []); 

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <AppNavigation/>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
