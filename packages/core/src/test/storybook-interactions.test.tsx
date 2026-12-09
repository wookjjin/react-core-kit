import { composeStories } from '@storybook/react-vite';
import { describe, it } from 'vitest';
import * as alertDialogStories from '@core/ui/alert-dialog/AlertDialog.stories';
import * as comboboxStories from '@core/ui/combobox/Combobox.stories';
import * as commandPaletteStories from '@core/ui/command-palette/CommandPalette.stories';
import * as datePickerStories from '@core/ui/date-picker/DatePicker.stories';
import * as dialogStories from '@core/ui/dialog/Dialog.stories';
import * as drawerStories from '@core/ui/drawer/Drawer.stories';

const { OpenAndCloseInteraction } = composeStories(dialogStories);
const { FocusCancelAndConfirm } = composeStories(alertDialogStories);
const { FilterAndSelectMultiple } = composeStories(comboboxStories);
const { SelectAndClearDate } = composeStories(datePickerStories);
const { SearchAndExecuteCommand } = composeStories(commandPaletteStories);
const { OpenAndDismissDrawer } = composeStories(drawerStories);

describe('Storybook interaction play tests (Portable Stories)', () => {
  it('runs Dialog OpenAndCloseInteraction play', async () => {
    await OpenAndCloseInteraction.run();
  });

  it('runs AlertDialog FocusCancelAndConfirm play', async () => {
    await FocusCancelAndConfirm.run();
  });

  it('runs Combobox FilterAndSelectMultiple play', async () => {
    await FilterAndSelectMultiple.run();
  });

  it('runs DatePicker SelectAndClearDate play', async () => {
    await SelectAndClearDate.run();
  });

  it('runs CommandPalette SearchAndExecuteCommand play', async () => {
    await SearchAndExecuteCommand.run();
  });

  it('runs Drawer OpenAndDismissDrawer play', async () => {
    await OpenAndDismissDrawer.run();
  });
});
