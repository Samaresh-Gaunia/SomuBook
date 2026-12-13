


// import React from 'react';
// import {
//   Modal,
//   View,
//   Text,
//   TouchableOpacity,
//   StyleSheet,
// } from 'react-native';

// type ShowAppAlertProps = {
//   visible: boolean;
//   title: string;
//   message: string;
//   type?: 'success' | 'error'| 'warning';
//   buttonText?: string;
//   cancelText?: string;
//   onPress: () => void;
//   onCancel?: () => void;
//   onClose: () => void;
// };

// const ShowAppAlert = ({
//   visible,
//   title,
//   message,
//   type = 'error',
//   buttonText = 'Got it',
//   cancelText,
//   onPress,
//   onCancel,
//   onClose,
// }: ShowAppAlertProps) => {
//   const isSuccess = type === 'success';

//   return (
//     <Modal
//       visible={visible}
//       transparent
//       animationType="fade"
//       statusBarTranslucent
//       onRequestClose={onClose}
//     >
//       <View style={styles.modalOverlay}>
//         <View style={styles.alertBox}>
//           {/* Alert icon */}
//           <View
//             style={[
//               styles.alertIcon,
//               {
//                 backgroundColor: isSuccess ? '#064E3B' : '#451A24',
//               },
//             ]}
//           >
//             <Text
//               style={[
//                 styles.alertIconText,
//                 {
//                   color: isSuccess ? '#34D399' : '#FB7185',
//                 },
//               ]}
//             >
//               {isSuccess ? '✓' : '!'}
//             </Text>
//           </View>

//           {/* Title */}
//           <Text style={styles.alertTitle}>{title}</Text>

//           {/* Message */}
//           <Text style={styles.alertMessage}>{message}</Text>

//           {/* Cancel button - shown only when cancelText is provided */}
//           {cancelText && onCancel && (
//             <TouchableOpacity
//               activeOpacity={0.8}
//               style={styles.alertCancelButton}
//               onPress={onCancel}
//             >
//               <Text style={styles.alertCancelText}>
//                 {cancelText}
//               </Text>
//             </TouchableOpacity>
//           )}

//           {/* Main action button */}
//           <TouchableOpacity
//             activeOpacity={0.8}
//             style={[
//               styles.alertButton,
//               {
//                 backgroundColor: isSuccess ? '#059669' : '#7C3AED',
//               },
//             ]}
//             onPress={onPress}
//           >
//             <Text style={styles.alertButtonText}>
//               {buttonText}
//             </Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </Modal>
//   );
// };

// export default ShowAppAlert;

// const styles = StyleSheet.create({
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.75)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 25,
//   },

//   alertBox: {
//     width: '100%',
//     maxWidth: 340,
//     backgroundColor: '#111827',
//     borderRadius: 24,
//     borderWidth: 1,
//     borderColor: '#293044',
//     padding: 28,
//     alignItems: 'center',
//     elevation: 20,
//   },

//   alertIcon: {
//     width: 68,
//     height: 68,
//     borderRadius: 34,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: 20,
//   },

//   alertIconText: {
//     fontSize: 36,
//     fontWeight: 'bold',
//   },

//   alertTitle: {
//     color: '#FFFFFF',
//     fontSize: 21,
//     fontWeight: 'bold',
//     textAlign: 'center',
//     marginBottom: 12,
//   },

//   alertMessage: {
//     color: '#9CA3AF',
//     fontSize: 14,
//     textAlign: 'center',
//     lineHeight: 22,
//     marginBottom: 25,
//   },

//   alertCancelButton: {
//     width: '100%',
//     height: 46,
//     borderRadius: 12,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: 10,
//     borderWidth: 1,
//     borderColor: '#293044',
//   },

//   alertCancelText: {
//     color: '#9CA3AF',
//     fontSize: 15,
//     fontWeight: '600',
//   },

//   alertButton: {
//     width: '100%',
//     height: 50,
//     borderRadius: 12,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   alertButtonText: {
//     color: '#FFFFFF',
//     fontSize: 15,
//     fontWeight: 'bold',
//   },
// });



import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

type ShowAppAlertProps = {
  visible: boolean;
  title: string;
  message: string;
  type?: 'success' | 'error' | 'warning';
  buttonText?: string;
  cancelText?: string;
  onPress: () => void;
  onCancel?: () => void;
  onClose: () => void;
};

const ShowAppAlert = ({
  visible,
  title,
  message,
  type = 'success',
  buttonText = 'Got it',
  cancelText,
  onPress,
  onCancel,
  onClose,
}: ShowAppAlertProps) => {
  const isSuccess = type === 'success';
  const isWarning = type === 'warning';

  const icon = isSuccess ? '✓' : isWarning ? '!' : '×';

  const iconColor = isSuccess
    ? '#34D399'
    : isWarning
    ? '#FBBF24'
    : '#FB7185';

  const iconBackground = isSuccess
    ? '#064E3B'
    : isWarning
    ? '#422006'
    : '#451A24';

  const buttonColor = isSuccess
    ? '#059669'
    : isWarning
    ? '#D97706'
    : '#DC2626';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.alertBox}>
          <View
            style={[
              styles.alertIcon,
              { backgroundColor: iconBackground },
            ]}
          >
            <Text
              style={[
                styles.alertIconText,
                { color: iconColor },
              ]}
            >
              {icon}
            </Text>
          </View>

          <Text style={styles.alertTitle}>{title}</Text>

          <Text style={styles.alertMessage}>{message}</Text>

          {cancelText && onCancel && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.alertCancelButton}
              onPress={onCancel}
            >
              <Text style={styles.alertCancelText}>
                {cancelText}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.alertButton,
              { backgroundColor: buttonColor },
            ]}
            onPress={onPress}
          >
            <Text style={styles.alertButtonText}>
              {buttonText}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default ShowAppAlert;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  alertBox: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#111827',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#293044',
    padding: 28,
    alignItems: 'center',
    elevation: 20,
  },

  alertIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  alertIconText: {
    fontSize: 36,
    fontWeight: 'bold',
  },

  alertTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },

  alertMessage: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 25,
  },

  alertCancelButton: {
    width: '100%',
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#293044',
  },

  alertCancelText: {
    color: '#9CA3AF',
    fontSize: 15,
    fontWeight: '600',
  },

  alertButton: {
    width: '100%',
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  alertButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});