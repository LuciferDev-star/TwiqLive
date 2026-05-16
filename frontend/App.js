import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import tw from "twrnc";

import FinNewsScreen from "./screens/FinNewsScreen";
import FNOScreen from "./screens/FNOScreen";
import SectorScreen from "./screens/SectorScreen";
import MainTabBar from "./components/MainTabBar";

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Tab.Navigator
          tabBar={(props) => <MainTabBar {...props} />}
          screenOptions={{
            headerStyle: tw`bg-[#101018]`,
            headerTitleStyle: tw`text-white font-bold`,
            headerTintColor: "#ffffff",
            tabBarInactiveTintColor: "#8d8da6",
            tabBarActiveTintColor: "#f472b6",
          }}
        >
          <Tab.Screen
            name="Fin News"
            component={FinNewsScreen}
            options={{ headerShown: false }}
          />
          <Tab.Screen
            name="F&O"
            component={FNOScreen}
            options={{ headerShown: false }}
          />
          <Tab.Screen
            name="Sectors"
            component={SectorScreen}
            options={{ headerShown: false }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
