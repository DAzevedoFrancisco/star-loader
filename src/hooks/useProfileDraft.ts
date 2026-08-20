import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import { AVATAR_EMOJIS } from '../constants';
import { useDialog } from '../context/DialogContext';
import { useI18n } from '../i18n/useI18n';
import * as repo from '../db/repository';
import type { Gender, UserProfile } from '../types';

export function useProfileDraft(initial?: UserProfile | null) {
  const { notify } = useDialog();
  const { t } = useI18n();
  const [firstName, setFirstName] = useState(initial?.firstName ?? '');
  const [lastName, setLastName] = useState(initial?.lastName ?? '');
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? '1998-01-15');
  const [gender, setGender] = useState<Gender>(initial?.gender ?? 'unspecified');
  const [avatarType, setAvatarType] = useState<UserProfile['avatarType']>(initial?.avatarType ?? 'icon');
  const [avatarValue, setAvatarValue] = useState(initial?.avatarValue ?? AVATAR_EMOJIS[0]);
  const [showDate, setShowDate] = useState(false);

  const preview = useMemo(
    () => ({ firstName, lastName, birthDate, gender, avatarType, avatarValue }),
    [firstName, lastName, birthDate, gender, avatarType, avatarValue],
  );

  const detailsReady = Boolean(firstName.trim() && lastName.trim());

  const applyPhoto = async (source: string) => {
    const dest = `${FileSystem.documentDirectory}poupe-avatar-${Date.now()}.jpg`;
    await FileSystem.copyAsync({ from: source, to: dest });
    setAvatarType('photo');
    setAvatarValue(dest);
  };

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      await notify({
        title: t('profile.galleryTitle'),
        message: t('profile.galleryDenied'),
      });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    await applyPhoto(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      await notify({
        title: t('profile.cameraTitle'),
        message: t('profile.cameraDenied'),
      });
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    await applyPhoto(result.assets[0].uri);
  };

  const save = async () => {
    if (!detailsReady) {
      await notify({
        title: t('onboard.incompleteTitle'),
        message: t('profile.incompleteShort'),
      });
      return false;
    }
    await repo.saveProfile({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate,
      gender,
      avatarType,
      avatarValue: avatarValue.split('?')[0],
    });
    return true;
  };

  return {
    firstName,
    setFirstName,
    lastName,
    setLastName,
    birthDate,
    setBirthDate,
    gender,
    setGender,
    avatarType,
    setAvatarType,
    avatarValue,
    setAvatarValue,
    showDate,
    setShowDate,
    preview,
    detailsReady,
    pickPhoto,
    takePhoto,
    save,
  };
}

export type ProfileDraft = ReturnType<typeof useProfileDraft>;
