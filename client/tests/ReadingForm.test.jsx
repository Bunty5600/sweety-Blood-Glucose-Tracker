import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ReadingForm from '../src/components/ReadingForm.jsx';
import { todayString } from '../src/utils/dates.js';

function renderForm(props = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(<ReadingForm onSubmit={onSubmit} {...props} />);
  return { onSubmit };
}

describe('ReadingForm', () => {
  it('shows the required-value message and does not submit', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();
    await user.click(screen.getByRole('button', { name: 'Add reading' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['700', 'Value must be between 40 and 600 mg/dl.'],
    ['120.5', 'Value must be between 40 and 600 mg/dl.'],
  ])('rejects value %s', async (value, message) => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText('Glucose value (mg/dl)'), value);
    await user.click(screen.getByRole('button', { name: 'Add reading' }));
    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  it('submits the valid value as a number', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();
    await user.type(screen.getByLabelText('Glucose value (mg/dl)'), '120');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith({ date: todayString(), slot: 'MORNING', value: 120 });
  });

  it('displays the exact server error', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue({
      response: { data: { error: 'You already have an After lunch reading for this date.' } },
    });
    render(<ReadingForm onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText('Glucose value (mg/dl)'), '120');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You already have an After lunch reading for this date.');
  });

  it('displays the serverError prop', () => {
    renderForm({ serverError: 'A server-side validation message.' });
    expect(screen.getByRole('alert')).toHaveTextContent('A server-side validation message.');
  });

  it('disables the button while submitting', async () => {
    const user = userEvent.setup();
    let finish;
    const onSubmit = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
    render(<ReadingForm onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText('Glucose value (mg/dl)'), '120');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));
    expect(screen.getByRole('button', { name: 'Please wait...' })).toBeDisabled();
    finish();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add reading' })).toBeEnabled());
  });

  it('rejects future dates', async () => {
    const { onSubmit } = renderForm();
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2999-01-01' } });
    fireEvent.change(screen.getByLabelText('Glucose value (mg/dl)'), { target: { value: '120' } });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Add reading' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
