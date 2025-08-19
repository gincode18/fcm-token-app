import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  SafeAreaView,
  Clipboard
} from 'react-native';
import messaging from '@react-native-firebase/messaging';

export default function App() {
  const [fcmToken, setFcmToken] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [permissionStatus, setPermissionStatus] = useState('');

  useEffect(() => {
    requestPermission();
    getFcmToken();
    setupNotificationListeners();
  }, []);

  const requestPermission = async () => {
    try {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        setPermissionStatus('Permission granted');
      } else {
        setPermissionStatus('Permission denied');
      }
    } catch (error) {
      console.error('Permission request error:', error);
      setPermissionStatus('Permission error');
    }
  };

  const getFcmToken = async () => {
    try {
      const token = await messaging().getToken();
      setFcmToken(token);
      console.log('FCM Token:', token);
    } catch (error) {
      console.error('Error getting FCM token:', error);
    }
  };

  const setupNotificationListeners = () => {
    // Foreground message listener
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      console.log('A new FCM message arrived!', JSON.stringify(remoteMessage));
      
      const newNotification = {
        id: Date.now().toString(),
        title: remoteMessage.notification?.title || 'No title',
        body: remoteMessage.notification?.body || 'No body',
        data: remoteMessage.data || {},
        timestamp: new Date().toLocaleString()
      };
      
      setNotifications(prev => [newNotification, ...prev]);
      
      Alert.alert(
        'New Notification!',
        `${newNotification.title}\n${newNotification.body}`
      );
    });

    // Background/quit state message handler
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('Message handled in the background!', remoteMessage);
    });

    // Handle notification opened app
    messaging().onNotificationOpenedApp(remoteMessage => {
      console.log('Notification caused app to open from background state:', remoteMessage);
    });

    // Check whether an initial notification is available
    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('Notification caused app to open from quit state:', remoteMessage);
        }
      });

    return unsubscribe;
  };

  const copyTokenToClipboard = () => {
    Clipboard.setString(fcmToken);
    Alert.alert('Copied!', 'FCM token copied to clipboard');
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Firebase Push Notifications</Text>
        
        {/* Permission Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Permission Status</Text>
          <Text style={[styles.statusText, 
            permissionStatus.includes('granted') ? styles.success : styles.error
          ]}>
            {permissionStatus}
          </Text>
        </View>

        {/* FCM Token Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>FCM Token</Text>
          <TouchableOpacity style={styles.tokenContainer} onPress={copyTokenToClipboard}>
            <Text style={styles.tokenText}>
              {fcmToken || 'Loading token...'}
            </Text>
            <Text style={styles.tapToCopy}>Tap to copy</Text>
          </TouchableOpacity>
        </View>

        {/* Notifications Section */}
        <View style={styles.section}>
          <View style={styles.notificationHeader}>
            <Text style={styles.sectionTitle}>Received Notifications ({notifications.length})</Text>
            {notifications.length > 0 && (
              <TouchableOpacity style={styles.clearButton} onPress={clearNotifications}>
                <Text style={styles.clearButtonText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {notifications.length === 0 ? (
            <Text style={styles.noNotifications}>No notifications received yet</Text>
          ) : (
            notifications.map((notification) => (
              <View key={notification.id} style={styles.notificationItem}>
                <Text style={styles.notificationTitle}>{notification.title}</Text>
                <Text style={styles.notificationBody}>{notification.body}</Text>
                <Text style={styles.notificationTime}>{notification.timestamp}</Text>
                {Object.keys(notification.data).length > 0 && (
                  <Text style={styles.notificationData}>
                    Data: {JSON.stringify(notification.data)}
                  </Text>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
  },
  success: {
    color: '#4CAF50',
  },
  error: {
    color: '#F44336',
  },
  tokenContainer: {
    backgroundColor: '#f0f0f0',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  tokenText: {
    fontSize: 12,
    color: '#333',
    lineHeight: 18,
  },
  tapToCopy: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 5,
    textAlign: 'center',
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  clearButton: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 5,
  },
  clearButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
  noNotifications: {
    fontSize: 16,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
  notificationItem: {
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  notificationBody: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
  },
  notificationTime: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  notificationData: {
    fontSize: 11,
    color: '#666',
    marginTop: 5,
    fontFamily: 'monospace',
  },
});
