import { StyleSheet } from 'react-native';
import KeyboardScreen from '../components/KeyboardScreen';
import ProfileForm from '../components/ProfileForm';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n/useI18n';

export default function EditProfileScreen({ navigation }: { navigation: { goBack: () => void } }) {
  const { profile, refresh } = useApp();
  const { t } = useI18n();

  return (
    <KeyboardScreen contentContainerStyle={styles.content}>
      <ProfileForm
        initial={profile}
        submitLabel={t('profile.save')}
        onSaved={async () => {
          await refresh();
          navigation.goBack();
        }}
      />
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, paddingBottom: 32 },
});
