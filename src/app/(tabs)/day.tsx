import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ScreenShell';
import { Hourglass24h } from '@/components/day/Hourglass24h';
import {
  QuickFillBar,
  QuickFillPreset,
} from '@/components/day/QuickFillBar';
import { TaskEditorSheet } from '@/components/day/TaskEditorSheet';
import { TaskListItem } from '@/components/day/TaskListItem';
import { WeekRibbon } from '@/components/day/WeekRibbon';
import { addDaysToDateKey, getWeekSlots } from '@/domain/defaults';
import { CategoryId, TaskBlock } from '@/domain/types';
import { computeDayBudget } from '@/engines/dayBudgetEngine';
import { useApp } from '@/state/AppContext';
import { COLORS } from '@/theme/colors';
import { SPACING } from '@/theme/spacing';
import { FONTS, MONO_NUMERIC } from '@/theme/typography';

export default function DayScreen() {
  const router = useRouter();
  const {
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    dayPlan,
    weekSummaries,
    activeTaskId,
    setActiveTaskId,
    addTask,
    editTask,
    adjustFoundationTask,
    toggleTaskCompleted,
    removeTask,
  } = useApp();

  const [editorVisible, setEditorVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskBlock | null>(null);

  const weekSlots = useMemo(
    () => getWeekSlots(selectedDateKey, todayKey),
    [selectedDateKey, todayKey]
  );

  const budget = useMemo(
    () => computeDayBudget(dayPlan.tasks),
    [dayPlan.tasks]
  );

  const sleepTask = useMemo(
    () => dayPlan.tasks.find((t) => t.isFoundation === 'sleep'),
    [dayPlan.tasks]
  );
  const workTask = useMemo(
    () => dayPlan.tasks.find((t) => t.isFoundation === 'work'),
    [dayPlan.tasks]
  );

  const completedCount = useMemo(
    () => dayPlan.tasks.filter((t) => t.status === 'completed').length,
    [dayPlan.tasks]
  );

  const handleShiftWeek = (deltaWeeks: number) => {
    setSelectedDateKey(addDaysToDateKey(selectedDateKey, deltaWeeks * 7));
  };

  const handleQuickAdd = async (preset: QuickFillPreset) => {
    await addTask({
      title: preset.title,
      categoryId: preset.categoryId,
      plannedMinutes: preset.plannedMinutes,
    });
  };

  const handleOpenCreate = () => {
    setEditingTask(null);
    setEditorVisible(true);
  };

  const handleOpenEdit = (task: TaskBlock) => {
    setEditingTask(task);
    setEditorVisible(true);
  };

  const handleSaveTask = async (data: {
    title: string;
    categoryId: CategoryId;
    plannedMinutes: number;
  }) => {
    if (editingTask) {
      await editTask(editingTask.id, data);
    } else {
      await addTask(data);
    }
  };

  const handleStartFocus = (task: TaskBlock) => {
    setActiveTaskId(task.id);
    router.navigate('/');
  };

  return (
    <ScreenShell>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Compact 7-day ribbon */}
        <WeekRibbon
          slots={weekSlots}
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
          summaries={weekSummaries}
          onSelectDate={setSelectedDateKey}
          onShiftWeek={handleShiftWeek}
          onJumpToday={() => setSelectedDateKey(todayKey)}
        />

        {/* 2. Interactive 24h Hourglass + Foundation Steppers */}
        <Hourglass24h
          budget={budget}
          sleepTask={sleepTask}
          workTask={workTask}
          onAdjustFoundation={adjustFoundationTask}
        />

        {/* 3. Zero-friction 1-tap Quick Fill-Up chips */}
        <QuickFillBar
          onQuickAdd={handleQuickAdd}
          onOpenCustom={handleOpenCreate}
        />

        {/* 4. Airy Mission List */}
        <View style={styles.missionsSection}>
          <View style={styles.missionsHeader}>
            <Text style={styles.missionsTitle}>Missions du jour</Text>
            <Text style={styles.missionsCount}>
              {completedCount}/{dayPlan.tasks.length} validées
            </Text>
          </View>

          <View style={styles.missionsList}>
            {dayPlan.tasks.map((task) => (
              <TaskListItem
                key={task.id}
                task={task}
                isActiveFocus={task.id === activeTaskId}
                onToggleComplete={toggleTaskCompleted}
                onEdit={handleOpenEdit}
                onStartFocus={handleStartFocus}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sheet for Create / Edit / Delete */}
      <TaskEditorSheet
        key={editorVisible ? (editingTask?.id ?? 'new-task') : 'closed'}
        visible={editorVisible}
        editingTask={editingTask}
        onClose={() => setEditorVisible(false)}
        onSave={handleSaveTask}
        onDelete={removeTask}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  missionsSection: {
    gap: SPACING.sm,
  },
  missionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  missionsTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  missionsCount: {
    fontFamily: FONTS.monoRegular,
    fontSize: 12,
    color: COLORS.textMuted,
    ...MONO_NUMERIC,
  },
  missionsList: {
    gap: SPACING.sm,
  },
});
