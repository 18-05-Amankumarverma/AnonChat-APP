import { Stack, useLocalSearchParams, usePathname } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Header from "./components/Header";

export default function RootLayout() {
  const pathname = usePathname();
  const params = useLocalSearchParams<{ name?: string | string[] }>();
  const chatName = Array.isArray(params.name) ? params.name[0] : params.name;

  const hideHeader =
    pathname === "/login" || pathname === "/signup";

  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={({ route }) => {
          const routeParams = route.params as
            | { name?: string | string[] }
            | undefined;
          const routeChatName = Array.isArray(routeParams?.name)
            ? routeParams?.name[0]
            : routeParams?.name;

          return {
            headerShown: !hideHeader,
            contentStyle: {
              backgroundColor: "#000",
            },
            header: hideHeader
              ? undefined
              : () => (
                  <Header
                    pathname={pathname}
                    chatName={routeChatName || chatName}
                  />
                ),
          };
        }}
      />
    </SafeAreaProvider>
  );
}
