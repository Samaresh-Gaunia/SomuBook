import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

import SignUp from '../component/SignUp';
import SignIn from '../component/SignIn';
import Dashboard from '../component/Dashboard';
import Challan from '../component/Challan';
import Client from '../component/Client';
import Profile from '../component/Profile';
import CreateChallan from '../component/CreateChallan';
import ChallanDetails from '../component/ChallanDetails';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import ForgotPassword from '../component/ForgotPassword';
//import BottomNavigation from './BottomNavigation';

export type RootStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
  Dashboard: undefined;
  Challan: undefined;
  Clients: undefined;
  Profile: undefined;
  CreateChallan: undefined;
  ChallanDetails: undefined;
  ForgotPassword: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigation = () => {
  const [initialRoute, setInitialRoute] = useState<
    'SignIn' | 'Dashboard' | null
  >(null);

  useEffect(() => {
    const checkLogin = async () => {
      const token = await AsyncStorage.getItem('token');
      setInitialRoute(token ? 'Dashboard' : 'SignIn');
    };

    checkLogin();
  }, []);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#176B45" />
      </View>
    );
  }
  return (
    <Stack.Navigator
      initialRouteName="SignIn"
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="SignIn" component={SignIn} />
      <Stack.Screen name="ForgotPassword" component={ForgotPassword} />

      <Stack.Screen name="SignUp" component={SignUp} />

      <Stack.Screen name="Dashboard" component={Dashboard} />

      <Stack.Screen name="Challan" component={Challan} />

      <Stack.Screen name="Clients" component={Client} />

      <Stack.Screen name="Profile" component={Profile} />

      <Stack.Screen name="CreateChallan" component={CreateChallan} />
      <Stack.Screen name="ChallanDetails" component={ChallanDetails} />
    </Stack.Navigator>
  );
};

export default AppNavigation;

// import React, { useEffect, useState } from "react";
// import { ActivityIndicator, View } from "react-native";
// import AsyncStorage from "@react-native-async-storage/async-storage";

// import { NavigationContainer } from "@react-navigation/native";
// import { createNativeStackNavigator } from "@react-navigation/native-stack";

// import SignIn from "../component/Signin";
// import SignUp from "../component/SignUp";
// import Dashboard from "../component/Dashboard";
// import Client from "../component/Client";
// import Challan from "../component/Challan";
// import Profile from "../component/Profile";

// export type RootStackParamList = {
//   SignIn: undefined;
//   SignUp: undefined;
//   Dashboard: undefined;
//   Client: undefined;
//   Challan: undefined;
//   Profile: undefined;
// };

// const Stack = createNativeStackNavigator<RootStackParamList>();

// export default function AppNavigation() {
//   const [initialRoute, setInitialRoute] =
//     useState<"SignIn" | "Dashboard" | null>(null);

//   useEffect(() => {
//     const checkLogin = async () => {
//       const token = await AsyncStorage.getItem("token");
//       setInitialRoute(token ? "Dashboard" : "SignIn");
//     };

//     checkLogin();
//   }, []);

//   if (!initialRoute) {
//     return (
//       <View style={{ flex: 1, justifyContent: "center" }}>
//         <ActivityIndicator size="large" color="#176B45" />
//       </View>
//     );
//   }

//   return (
//     <NavigationContainer>
//       <Stack.Navigator
//         initialRouteName={initialRoute}
//         screenOptions={{
//           headerShown: false
//         }}
//       >
//         <Stack.Screen name="SignIn" component={SignIn} />
//         <Stack.Screen name="SignUp" component={SignUp} />
//         <Stack.Screen name="Dashboard" component={Dashboard} />
//         <Stack.Screen name="Client" component={Client} />
//         <Stack.Screen name="Challan" component={Challan} />
//         <Stack.Screen name="Profile" component={Profile} />
//       </Stack.Navigator>
//     </NavigationContainer>
//   );
// }
