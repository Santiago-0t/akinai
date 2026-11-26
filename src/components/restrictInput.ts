import type { ChangeEvent, FormEvent } from "react";
import { sanitize, type Charset } from "../shared/charset.ts";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/**
 * Props that keep a text field to its charset: typed characters outside it are
 * blocked before they appear (no caret jump), and pasted or autofilled text is cleaned.
 */
export function restrictInput(charset: Charset, onValue: (value: string) => void) {
  return {
    onBeforeInput: (event: FormEvent<Field>) => {
      const data = (event.nativeEvent as InputEvent).data;
      // Only single typed characters are blocked up front; multi-character inserts
      // (autocomplete, dictation, IME) go through and are cleaned in onChange.
      const expected = charset.uppercase ? data?.toUpperCase() : data;
      if (data?.length === 1 && sanitize(charset, data) !== expected) {
        event.preventDefault();
      }
    },
    onChange: (event: ChangeEvent<Field>) => onValue(sanitize(charset, event.target.value)),
  };
}
