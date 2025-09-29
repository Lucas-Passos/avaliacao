import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer} from '@react-navigation/native';
import { createNativeStackNavigator} from '@react-navigation/native-stack';
import TelaCrud from './src/telas/telaCrud'; 

const Pilha = createNativeStackNavigator(); // Usando Pilha para Stack

export default function App() {
  return (
    <NavigationContainer>
      <Pilha.Navigator initialRouteName="DemoCRUD">
        <Pilha.Screen
          name="DemoCRUD"
          component={TelaCrud}
          options={{
            title: 'SA - Clientes/Pedidos'
          }}
        />
      </Pilha.Navigator>
    </NavigationContainer>
  );
}