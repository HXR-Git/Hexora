import React, { useLayoutEffect } from 'react';
import { View, Text, Platform, TouchableOpacity, ScrollView, Dimensions, Image } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import DashboardScreen from './DashboardScreen';
import LongTermScreen from './LongTermScreen';
import SwingTradingScreen from './SwingTradingScreen';
import MutualFundsScreen from './MutualFundsScreen';
import FundTrackerScreen from './FundTrackerScreen';

const Tab = createBottomTabNavigator();

const { width: screenWidth } = Dimensions.get('window');
const capsuleWidth = screenWidth - 60;
const tabItemWidth = capsuleWidth / 4;

export default function InvestmentTrackerTabs({ navigation }) {

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  return (
    <Tab.Navigator
      tabBar={({ state, descriptors, navigation: tabNavigation }) => {
        return (
          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}>

            <LinearGradient
              colors={['transparent', 'rgba(13, 13, 18, 0.8)', 'rgba(13, 13, 18, 1)']}
              locations={[0, 0.4, 1]}
              style={{
                position: 'absolute',
                bottom: 0, left: 0, right: 0,
                height: Platform.OS === 'ios' ? 140 : 120,
              }}
            />

            <View style={{
              marginHorizontal: 30,
              marginBottom: Platform.OS === 'ios' ? 30 : 20,
              borderRadius: 40,
              backgroundColor: '#1A1A24',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.5,
              shadowRadius: 15,
              elevation: 10,
              height: 75,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.05)',
            }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={tabItemWidth}
                decelerationRate="fast"
                contentContainerStyle={{ alignItems: 'center', height: '100%' }}
              >
                {state.routes.map((route, index) => {
                  const isFocused = state.index === index;
                  const color = isFocused ? '#00D2FF' : '#6A6A80';

                  const onPress = () => {
                    const event = tabNavigation.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!isFocused && !event.defaultPrevented) {
                      tabNavigation.navigate(route.name);
                    }
                  };

                  let iconElement;
                  if (route.name === 'Dashboard') {
                    iconElement = <Ionicons name={isFocused ? 'grid' : 'grid-outline'} size={22} color={color} />;
                  } else {
                    let imageSource;
                    if (route.name === 'Long Term') imageSource = require('../../assets/graph.png');
                    else if (route.name === 'Swing') imageSource = require('../../assets/candlestick.png');
                    else if (route.name === 'Mutual Funds') imageSource = require('../../assets/fund.png');
                    else if (route.name === 'Fund Tracker') imageSource = require('../../assets/saving.png');

                    iconElement = <Image source={imageSource} style={{ width: 22, height: 22, tintColor: color }} resizeMode="contain" />;
                  }

                  return (
                    <TouchableOpacity
                      key={index}
                      onPress={onPress}
                      style={{ width: tabItemWidth, alignItems: 'center', justifyContent: 'center', height: '100%' }}
                    >
                      {iconElement}
                      <Text style={{ color: color, fontSize: 10, fontWeight: '600', marginTop: 4, textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit>
                        {route.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  onPress={() => navigation.navigate('Auth', { target: 'InvestmentsFeed' })}
                  style={{ width: tabItemWidth, alignItems: 'center', justifyContent: 'center', height: '100%' }}
                >
                  <Ionicons name="swap-horizontal-outline" size={24} color="#6A6A80" />
                  <Text style={{ color: '#6A6A80', fontSize: 10, fontWeight: '600', marginTop: 4, textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit>
                    Transaction
                  </Text>
                </TouchableOpacity>

              </ScrollView>
            </View>
          </View>
        );
      }}
      screenOptions={{
        headerShown: true,
        headerTitle: () => (
          // 🟢 CLICKABLE GLOBAL HEXORA HEADER
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Home')}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingRight: 40 }}
          >
            <Image source={require('../../assets/logo.png')} style={{ width: 32, height: 32, marginRight: 8 }} resizeMode="contain" />
            <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800', letterSpacing: 2.5, textTransform: 'uppercase' }}>
              HE<Text style={{ color: '#33aed4' }}>X</Text>ORA
            </Text>
          </TouchableOpacity>
        ),
        headerTitleAlign: 'center',
        headerStyle: { backgroundColor: '#1A1A24', borderBottomWidth: 1, borderBottomColor: '#333344', shadowOpacity: 0, elevation: 0 },
        headerLeft: () => null,
      }}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Long Term" component={LongTermScreen} />
      <Tab.Screen name="Swing" component={SwingTradingScreen} />
      <Tab.Screen name="Mutual Funds" component={MutualFundsScreen} />
      <Tab.Screen name="Fund Tracker" component={FundTrackerScreen} />
    </Tab.Navigator>
  );
}
