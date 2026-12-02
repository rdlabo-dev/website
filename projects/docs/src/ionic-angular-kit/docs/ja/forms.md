---
title: フォーム
---

このエントリーポイントは Angular 22 の Signal Forms に対応します。

アプリの起動時に一度だけアダプターを登録し、`FormField` と `KitIonicFormField` で Signal Forms を Ionic のフォームコントロールにバインドします。

```ts
import { Component, signal } from '@angular/core';
import type { ApplicationConfig } from '@angular/core';
import { FormField, form, required, email, maxLength } from '@angular/forms/signals';
import { IonInput } from '@ionic/angular';
import { KitIonicFormField, provideKitIonicSignalForms } from '@rdlabo/ionic-angular-kit/forms';

export const appConfig: ApplicationConfig = {
  providers: [provideKitIonicSignalForms()],
};

@Component({
  selector: 'app-profile',
  imports: [FormField, KitIonicFormField, IonInput],
  template: `
    <ion-input label="Name" [formField]="profileForm.name"></ion-input>
    <ion-input label="Email" type="email" [formField]="profileForm.email"></ion-input>
  `,
})
export class ProfilePage {
  readonly profile = signal({ name: '', email: '' });
  readonly profileForm = form(this.profile, (path) => {
    required(path.name);
    email(path.email);
    maxLength(path.name, 200);
  });
}
```

必須フィールドが空のままフォーカスを外すと、Ionic が `errorText` を表示し、コントロールは invalid かつ touched の状態になります。`ion-input`、`ion-textarea`、`ion-select`、`ion-checkbox`、`ion-radio-group`、`ion-toggle` では、明示した検証メッセージのうち最初の空でないものをアダプターが `errorText` に設定します。Angular のバリデーターがメッセージを返さない場合は、エラーの `kind` と入力制約のメタデータから汎用の英語メッセージを生成します。組み込みのバリデーターには個別のメッセージ設定が不要です。

未知のカスタムエラーには `Enter a valid value.` が使われます。業務ルールに関するエラーはフィールドの検証とは別に処理してください。互換性を保つため、明示した検証メッセージが引き続き優先されます。`errorText` を明示するか `[errorText]` をバインドした場合、アダプターは生成されません。

バリデーターの定義を変えずにメッセージを翻訳するには、既定のメッセージを返す関数を差し替えます。

```ts
import type { ValidationError } from '@angular/forms/signals';
import { KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER } from '@rdlabo/ionic-angular-kit/forms';

export const appConfig: ApplicationConfig = {
  providers: [
    provideKitIonicSignalForms(),
    {
      provide: KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER,
      useValue: (error: ValidationError) => localizedMessageFor(error),
    },
  ],
};
```

Angular は、複数の `provideSignalFormsConfig` で指定した CSS クラス設定を統合しません。アプリでも独自に設定する場合は、必要なクラスの対応付けを一つのプロバイダーにまとめてください。

検査の設定は [ESLintでKitの使い方をチェック](/docs/eslint) を参照してください。
