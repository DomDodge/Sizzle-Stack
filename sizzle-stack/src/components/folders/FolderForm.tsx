import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Image, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Colors, FolderColors } from '../../constants/Colors';
import { fieldBorder } from '../../constants/Styles';
import { Folder, NewFolder, Recipe, useColors } from '../../context/recipe_context';
import { pickRecipeImage } from '../../utils/pickRecipeImage';
import { AppText } from '../AppText';
import FormField from '../ui/FormField';
import PrimaryButton from '../ui/PrimaryButton';
import TextField from '../ui/TextField';
import FolderBar from './FolderBar';

interface FolderFormProps {
  existing?: Folder;
  recipes?: Recipe[]; // the folder's recipes, for the preview
  defaultColor: string;
  onSubmit: (folder: NewFolder) => Promise<void>;
  onDelete?: () => void;
}

// Name, color and optional photo for a new or existing folder, with a live preview of its bar.
export default function FolderForm({ existing, recipes = [], defaultColor, onSubmit, onDelete }: FolderFormProps) {
  const c = useColors();
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState(existing?.color ?? defaultColor);
  const [image, setImage] = useState(existing?.image ?? '');
  const [saving, setSaving] = useState(false);
  const canSave = name.trim() !== '' && !saving;

  const pickImage = async () => {
    Keyboard.dismiss();
    const uri = await pickRecipeImage();
    if (uri) setImage(uri);
  };

  const submit = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), color, image });
    } catch (e) {
      console.warn('Failed to save folder', e);
      Alert.alert('Could not save folder', e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  };

  // Recipes are never deleted with a folder, so the message says where they go.
  const confirmDelete = () => {
    if (!onDelete) return;
    if (Platform.OS === 'web') return onDelete();
    Alert.alert('Delete folder?', `"${existing?.name}" will be removed. Its recipes will move back to your Recipes screen.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onDelete },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.preview}>
        <FolderBar folder={{ name: name.trim(), color, image }} recipes={recipes} />
      </View>

      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Weeknight Dinners"
        returnKeyType="done"
        maxLength={40}
      />

      <FormField label="Color">
        <View style={styles.swatches}>
          {FolderColors.map((option) => {
            const selected = option.value === color;
            return (
              <Pressable
                key={option.value}
                onPress={() => setColor(option.value)}
                style={styles.swatchItem}
                hitSlop={4}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ selected }}
              >
                <View style={[styles.swatch, { backgroundColor: option.value }, selected && { borderColor: c.text }]}>
                  {selected && <Ionicons name="checkmark" size={20} color="#FFFFFF" />}
                </View>
                <AppText variant="caption" style={{ color: selected ? c.text : c.textMuted }}>{option.label}</AppText>
              </Pressable>
            );
          })}
        </View>
      </FormField>

      <FormField label="Photo (optional)">
        {image ? (
          <View style={styles.imageRow}>
            <Image source={{ uri: image }} style={styles.imagePreview} />
            <Pressable onPress={pickImage} hitSlop={8} accessibilityRole="button">
              <AppText variant="button" style={styles.link}>Change</AppText>
            </Pressable>
            <Pressable onPress={() => setImage('')} hitSlop={8} accessibilityRole="button">
              <AppText variant="button" style={styles.remove}>Remove</AppText>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={pickImage}
            style={styles.addImage}
            android_ripple={{ color: Colors.rippleNeutral, foreground: true }}
            accessibilityRole="button"
          >
            <Ionicons name="image-outline" size={20} color={c.textMuted} />
            <AppText style={{ color: c.textMuted }}>Add a photo</AppText>
          </Pressable>
        )}
      </FormField>

      <PrimaryButton
        label={saving ? 'Saving...' : existing ? 'Save Changes' : 'Create Folder'}
        onPress={submit}
        disabled={!canSave}
        style={styles.submit}
      />
      {existing && onDelete && (
        <PrimaryButton label="Delete Folder" onPress={confirmDelete} disabled={saving} style={styles.delete} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  preview: { marginBottom: 20 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  swatchItem: { alignItems: 'center', gap: 4, minWidth: 48 },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  imagePreview: { width: 72, height: 54, borderRadius: 8 },
  link: { color: Colors.link },
  remove: { color: Colors.danger },
  addImage: {
    ...fieldBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 54,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  submit: { backgroundColor: Colors.link, marginTop: 12 },
  delete: { backgroundColor: Colors.danger, marginTop: 10 },
});
