type FileAcceptType =
  | 'image/*'
  | 'video/*'
  | 'audio/*'
  | '.pdf'
  | '.png'
  | '.jpg'
  | '.jpeg'
  | '.webp'
  | '.gif'
  | '.doc'
  | '.docx'
  | '.xls'
  | '.xlsx'
  | (string & {});

export type SelectFileOptions = {
  accept?: FileAcceptType;
  multiple?: boolean;
};

export function openFilePicker(
  options: SelectFileOptions & { multiple: true }
): Promise<File[]>;
export function openFilePicker(
  options?: SelectFileOptions & { multiple?: false }
): Promise<File | null>;
export function openFilePicker(
  options: SelectFileOptions = {}
): Promise<File | File[] | null> {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';

    if (options.accept) input.accept = options.accept;
    if (options.multiple) input.multiple = true;

    input.onchange = () => {
      const files = input.files;

      if (!files || files.length === 0) {
        resolve(options.multiple ? [] : null);
        return;
      }

      if (options.multiple) {
        resolve(Array.from(files));
      } else {
        resolve(files[0]);
      }
    };

    input.oncancel = () => {
      resolve(options.multiple ? [] : null);
    };

    input.click();
  });
}
