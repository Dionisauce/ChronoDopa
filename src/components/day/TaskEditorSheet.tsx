import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Minus, Plus, Trash2, X } from 'lucide-react-native';
import { CATEGORY_BY_ID, DEFAULT_CATEGORIES } from '@/domain/categories';
import { formatMinutesCompact } from '@/domain/defaults';
import { CategoryId, TaskBlock } from '@/domain/types';
import { COLORS } from '@/theme/colors';
import { RADIUS, SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

const DURATION_PRESETS = [15, 30, 45, 60, 90, 120, 180] as const;

interface TaskEditorSheetProps {
  visible: boolean;
  editingTask: TaskBlock | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    categoryId: CategoryId;
    plannedMinutes: number;
  }) => Promise<void>;
  onDelete?: (taskId: string) => Promise<void>;
}

export function TaskEditorSheet({
  visible,
  editingTask,
  onClose,
  onSave,
  onDelete,
}: TaskEditorSheetProps) {
  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [categoryId, setCategoryId] = useState<CategoryId>(
    editingTask?.categoryId ?? 'learning'
  );
  const [plannedMinutes, setPlannedMinutes] = useState(
    editingTask?.plannedMinutes ?? 60
  );

  const selectedCategory = CATEGORY_BY_ID[categoryId];
  const isFoundation = editingTask?.isFoundation != null;

  const adjustMinutes = (delta: number) => {
    setPlannedMinutes((prev) => Math.max(15, Math.min(720, prev + delta)));
  };

  const handleSave = async () => {
    const cleanTitle = title.trim() || selectedCategory.label;
    await onSave({
      title: cleanTitle,
      categoryId,
      plannedMinutes,
    });
    onClose();
  };

  const handleDelete = async () => {
    if (editingTask && onDelete) {
      await onDelete(editingTask.id);
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Fermer l'éditeur"
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {editingTask ? 'Modifier la mission' : 'Nouvelle mission'}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              style={styles.closeBtn}
            >
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
          >
            {/* Title input */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Mission</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={`Ex. ${selectedCategory.label}`}
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Titre de la mission"
                style={styles.input}
                returnKeyType="done"
              />
            </View>

            {/* Category selector */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Catégorie</Text>
              <View style={styles.categoryWrap}>
                {DEFAULT_CATEGORIES.map((cat) => {
                  const active = cat.id === categoryId;
                  return (
                    <Pressable
                      key={cat.id}
                      disabled={isFoundation}
                      onPress={() => setCategoryId(cat.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`Catégorie ${cat.label}`}
                      style={[
                        styles.catChip,
                        active && {
                          backgroundColor: `${cat.colorHex}22`,
                          borderColor: `${cat.colorHex}80`,
                        },
                        isFoundation && !active && styles.catChipDisabled,
                      ]}
                    >
                      <Text style={styles.catEmoji}>{cat.lootIcon}</Text>
                      <Text
                        style={[
                          styles.catText,
                          active && styles.catTextActive,
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Duration selector (multiples of 15m) */}
            <View style={styles.fieldGroup}>
              <View style={styles.durationHeader}>
                <Text style={styles.fieldLabel}>Durée prévue</Text>
                <View style={styles.durationStepper}>
                  <Pressable
                    onPress={() => adjustMinutes(-15)}
                    accessibilityRole="button"
                    accessibilityLabel="Réduire de 15 minutes"
                    style={styles.durStepBtn}
                  >
                    <Minus size={15} color={COLORS.textSecondary} />
                  </Pressable>
                  <Text
                    style={[
                      styles.durationValue,
                      { color: selectedCategory.colorHex },
                    ]}
                  >
                    {formatMinutesCompact(plannedMinutes)}
                  </Text>
                  <Pressable
                    onPress={() => adjustMinutes(15)}
                    accessibilityRole="button"
                    accessibilityLabel="Augmenter de 15 minutes"
                    style={styles.durStepBtn}
                  >
                    <Plus size={15} color={COLORS.textPrimary} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.presetRow}>
                {DURATION_PRESETS.map((mins) => {
                  const active = plannedMinutes === mins;
                  return (
                    <Pressable
                      key={mins}
                      onPress={() => setPlannedMinutes(mins)}
                      accessibilityRole="button"
                      accessibilityLabel={`Durée ${formatMinutesCompact(mins)}`}
                      style={[
                        styles.presetChip,
                        active && {
                          backgroundColor: `${selectedCategory.colorHex}22`,
                          borderColor: `${selectedCategory.colorHex}70`,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          active && { color: COLORS.textPrimary },
                        ]}
                      >
                        {formatMinutesCompact(mins)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Footer actions */}
          <View style={styles.footer}>
            {editingTask && !isFoundation && onDelete && (
              <Pressable
                onPress={handleDelete}
                accessibilityRole="button"
                accessibilityLabel="Supprimer la mission"
                style={({ pressed }) => [
                  styles.deleteBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Trash2 size={18} color="#F87171" />
              </Pressable>
            )}

            <Pressable
              onPress={handleSave}
              accessibilityRole="button"
              accessibilityLabel={
                editingTask ? 'Enregistrer la mission' : 'Ajouter la mission'
              }
              style={({ pressed }) => [
                styles.saveBtn,
                { backgroundColor: selectedCategory.colorHex },
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.saveBtnText}>
                {editingTask ? 'Enregistrer' : 'Ajouter au sablier'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
    maxHeight: '85%',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  headerTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 17,
    color: COLORS.textPrimary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    gap: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  fieldGroup: {
    gap: SPACING.sm,
  },
  fieldLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONTS.sansMedium,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  catChipDisabled: {
    opacity: 0.35,
  },
  catEmoji: {
    fontSize: 13,
  },
  catText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  catTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.textPrimary,
  },
  durationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  durationStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  durStepBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationValue: {
    fontFamily: FONTS.monoBold,
    fontSize: 16,
    minWidth: 52,
    textAlign: 'center',
    ...MONO_NUMERIC,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  presetText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
    ...MONO_NUMERIC,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  deleteBtn: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(248, 113, 113, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1,
    height: 50,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.background,
  },
  pressed: {
    opacity: 0.78,
  },
});
