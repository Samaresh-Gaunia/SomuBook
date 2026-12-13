import React from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator
} from "react-native";

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  color?: string;
};

export default function AppButton({
  title,
  onPress,
  loading = false,
  color = "#176B45"
}: Props) {
  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: color }]}
      onPress={onPress}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.text}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 15,
    borderRadius: 9,
    alignItems: "center",
    marginVertical: 7
  },
  text: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16
  }
});