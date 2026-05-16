import React from "react";
import { View, Text } from "react-native";
import tw from "twrnc";

export default function SectorCard({ item }) {
  return (
    <View style={tw`mb-4 rounded-2xl border border-[#353552] bg-[#1f1f31] p-4`}>
      <Text style={tw`mb-2 text-lg font-bold text-white`}>{item.sector}</Text>
      <Text style={tw`text-xs text-slate-300`}>Trend: {item.trend}</Text>
      <Text style={tw`text-xs text-slate-300`}>Strength: {item.strength}</Text>
    </View>
  );
}
