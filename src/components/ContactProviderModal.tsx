import React from 'react';
import { Linking, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radii } from '../theme/colors';
import { CompanyDirectoryItem } from '../types/models';
import { AppButton } from './CommonUI';

export function ContactProviderModal({
  visible,
  title,
  subtitle,
  provider,
  onClose,
  onOpenProfile,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  provider: CompanyDirectoryItem | null;
  onClose: () => void;
  onOpenProfile?: (userId: string) => void;
}) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} style={styles.overlay} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.box} onPress={() => {}}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>PHONE</Text>
              <Text style={styles.val}>{provider?.phone || 'Not provided'}</Text>
            </View>
            {provider?.phone ? (
              <AppButton
                title="Call"
                onPress={() => Linking.openURL(`tel:${provider.phone.replace(/\s+/g, '')}`)}
                style={styles.smallBtn}
              />
            ) : null}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>EMAIL</Text>
              <Text style={styles.val}>{provider?.email || 'Not provided'}</Text>
            </View>
            {provider?.email ? (
              <AppButton
                title="Email"
                variant="secondary"
                onPress={() =>
                  Linking.openURL(
                    `mailto:${provider.email}?subject=${encodeURIComponent(`Inquiry regarding ${title}`)}`
                  )
                }
                style={styles.smallBtn}
              />
            ) : null}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>LOCATION</Text>
              <Text style={styles.val}>{provider?.location || 'Not provided'}</Text>
            </View>
          </View>

          <View style={styles.footer}>
            {provider?.id && onOpenProfile ? (
              <AppButton
                title="View Company Profile →"
                onPress={() => {
                  onClose();
                  onOpenProfile(provider.id);
                }}
                style={{ flex: 1 }}
              />
            ) : null}
            <AppButton title="Close" variant="secondary" onPress={onClose} />
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  box: {
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    padding: 20,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.navy,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.slate500,
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 15,
    color: Colors.slate600,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.slate50,
    borderWidth: 1,
    borderColor: Colors.slate200,
    borderRadius: Radii.md,
    padding: 12,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.slate500,
    marginBottom: 2,
  },
  val: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.navy,
  },
  smallBtn: {
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  footer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
});
