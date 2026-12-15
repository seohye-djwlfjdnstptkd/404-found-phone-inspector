// S02 사진 촬영: 카메라 미리보기 + 점선 가이드 틀 + 셔터/앨범
import { Ionicons } from "@expo/vector-icons";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../components/ui";
import { session } from "../lib/session";
import { colors } from "../lib/theme";

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const [retryReason, setRetryReason] = useState<string | null>(null);
  // 품질 검사에서 미달로 돌아왔으면 안내 배너 표시
  useFocusEffect(
    useCallback(() => {
      setRetryReason(session.retryReason);
    }, [])
  );
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  // PC 웹캠은 전면 카메라뿐이라, 웹에서 터치 화면이 아니면 전면으로 시작
  const [facing, setFacing] = useState<CameraType>(
    Platform.OS === "web" && typeof navigator !== "undefined" && navigator.maxTouchPoints === 0 ? "front" : "back"
  );

  const goNext = (uri: string) => {
    session.photoUri = uri;
    session.retryReason = null;
    router.push("/quality");
  };

  const shoot = async () => {
    if (!cameraRef.current || busy) return;
    setBusy(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      if (photo?.uri) goNext(photo.uri);
    } finally {
      setBusy(false);
    }
  };

  const pickAlbum = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.9 });
    if (!r.canceled) goNext(r.assets[0].uri);
  };

  return (
    <View style={styles.container}>
      {/* 상단 바 */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#fff" />
        </Pressable>
        <Text style={styles.topTitle}>사진 촬영</Text>
        <Pressable onPress={() => router.push("/help")} hitSlop={12}>
          <Ionicons name="help-circle-outline" size={26} color="#fff" />
        </Pressable>
      </View>

      {/* 품질 미달로 돌아왔을 때 안내 배너 */}
      {retryReason !== null && (
        <View style={styles.banner}>
          <Ionicons name="alert-circle" size={18} color={colors.danger} />
          <Text style={styles.bannerText} numberOfLines={2}>
            다시 찍어주세요{retryReason ? ` · ${retryReason}` : ""}
          </Text>
          <Pressable onPress={() => router.push("/help")}>
            <Text style={styles.bannerLink}>왜 그런가요?</Text>
          </Pressable>
        </View>
      )}

      {/* 카메라 + 가이드 틀 */}
      <View style={styles.cameraArea}>
        {permission?.granted ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing={facing}
            onCameraReady={() => setReady(true)}
            onMountError={() => setReady(false)}
          />
        ) : (
          <View style={styles.permBox}>
            <Text style={styles.permText}>카메라로 촬영하려면 권한이 필요해요.{"\n"}앨범에서 사진을 골라도 돼요.</Text>
            {permission && (
              <Button title="카메라 권한 허용" onPress={requestPermission} style={{ marginTop: 16, alignSelf: "center" }} />
            )}
          </View>
        )}
        <View pointerEvents="none" style={styles.overlay}>
          <Text style={styles.frameHint}>폰을 틀 안에 맞춰주세요</Text>
          <View style={styles.frame} />
          <View style={styles.chips}>
            <Text style={styles.chip}>화면 끄기</Text>
            <Text style={styles.chip}>반사광 없음</Text>
          </View>
        </View>
      </View>

      {/* 하단 셔터/앨범 */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable style={styles.album} onPress={pickAlbum}>
          <Ionicons name="images-outline" size={24} color="#fff" />
          <Text style={styles.albumText}>앨범</Text>
        </Pressable>
        <Pressable
          style={[styles.shutter, (!permission?.granted || !ready) && { opacity: 0.4 }]}
          onPress={shoot}
          disabled={!permission?.granted || !ready || busy}
        >
          {busy ? <ActivityIndicator color="#fff" /> : <View style={styles.shutterInner} />}
        </Pressable>
        <Pressable
          style={styles.album}
          onPress={() => {
            setReady(false);
            setFacing((f) => (f === "back" ? "front" : "back"));
          }}
        >
          <Ionicons name="camera-reverse-outline" size={24} color="#fff" />
          <Text style={styles.albumText}>전환</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark },
  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 10,
  },
  topTitle: { color: "#fff", fontSize: 17, fontWeight: "700" },
  banner: {
    flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 16, marginBottom: 8,
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.dangerSoft,
  },
  bannerText: { flex: 1, color: colors.danger, fontWeight: "600", fontSize: 13 },
  bannerLink: { color: colors.primaryDark, fontWeight: "700", fontSize: 13, textDecorationLine: "underline" },
  cameraArea: { flex: 1, overflow: "hidden" },
  permBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  permText: { color: "#ccc", textAlign: "center", lineHeight: 22 },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", gap: 14 },
  frameHint: { color: "#fff", fontSize: 14, fontWeight: "600" },
  frame: {
    width: "62%", aspectRatio: 0.5, borderWidth: 3, borderColor: "#fff", borderStyle: "dashed", borderRadius: 24,
  },
  chips: { flexDirection: "row", gap: 8 },
  chip: {
    color: "#fff", fontSize: 12, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.6)", backgroundColor: "rgba(0,0,0,0.35)", overflow: "hidden",
  },
  bottom: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 32, paddingTop: 20,
  },
  album: { width: 56, alignItems: "center", gap: 4 },
  albumText: { color: "#fff", fontSize: 12 },
  shutter: {
    width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: "#fff",
    alignItems: "center", justifyContent: "center",
  },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.danger },
});
