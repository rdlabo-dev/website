---
title: ESLintでKitの使い方をチェック
headingAliases:
  "modal%E4%BD%9C%E6%88%90%E3%82%92launcher%E3%81%AB%E7%BD%AE%E3%81%8F": "%E3%83%A2%E3%83%BC%E3%83%80%E3%83%AB%E3%81%AE%E4%BD%9C%E6%88%90%E3%82%92%E8%B5%B7%E5%8B%95%E9%96%A2%E6%95%B0%E3%81%AB%E3%81%BE%E3%81%A8%E3%82%81%E3%82%8B"
  "%E9%9D%9E%E5%90%8C%E6%9C%9F%E3%82%A2%E3%82%AF%E3%82%B7%E3%83%A7%E3%83%B3%E3%82%92wrap%E3%81%99%E3%82%8B": "%E9%9D%9E%E5%90%8C%E6%9C%9F%E3%82%A2%E3%82%AF%E3%82%B7%E3%83%A7%E3%83%B3%E3%82%92%E3%83%A9%E3%83%83%E3%83%97%E3%81%99%E3%82%8B"
  "signal-forms-adapter%E3%81%AB%E5%90%88%E3%82%8F%E3%81%9B%E3%82%8B": "signal-forms-%E3%81%AE%E3%82%A2%E3%83%80%E3%83%97%E3%82%BF%E3%83%BC%E3%81%AB%E5%90%88%E3%82%8F%E3%81%9B%E3%82%8B"
---

Ionic Angular アプリ全体で、モーダルの開き方、非同期アクションの処理、フォームエラーの表示を統一できます。`@rdlabo/eslint-plugin-rules` は `@rdlabo/ionic-angular-kit` を使う際の呼び出し方を検査します。

## 使う検査を有効にする

Angular／Angular ESLint 21–22 を設定済みの Ionic Angular 9 アプリで、次を実行します。

```sh
npm install --save-dev @rdlabo/eslint-plugin-rules@22
```

既存の検査を残したまま、`eslint.config.mjs` へ次のエントリを統合します。4つのルールを有効にします。アプリで使っているKit機能に合わせて選んでください。

```js
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules';

export default tseslint.config(
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    processor: angular.processInlineTemplates,
    plugins: { '@rdlabo/rules': rdlabo },
    rules: {
      '@rdlabo/rules/deny-overlay-create': 'error',
      '@rdlabo/rules/prefer-modal-launcher': 'error',
    },
  },
  {
    files: ['**/*.html'],
    languageOptions: { parser: angular.templateParser },
    plugins: { '@rdlabo/rules': rdlabo },
    rules: {
      '@rdlabo/rules/prefer-disable-handler': 'error',
      '@rdlabo/rules/require-ion-error-text': 'error',
    },
  },
);
```

これらのルールは `rdlabo.configs.recommended` にも含まれます。

## モーダルの作成を起動関数にまとめる

`deny-overlay-create` は、`ModalController`・`PopoverController` の `.create()` 呼び出しを報告します。`prefer-modal-launcher` は、`presentModal` 呼び出しが `launch*` 関数内にあることを検査します。

[オーバーレイの設定](/ionic-angular-kit/docs/storage-overlays)の `overlay` と `DetailPage` を使う場合、次の呼び出しはルールに違反します。

```ts
export const openDetail = () => overlay.presentModal(DetailPage);
```

起動関数を経由してモーダルを開きます。

```ts
export const launchDetail = () => overlay.presentModal(DetailPage);
```

## 非同期アクションをラップする

`prefer-disable-handler` は、ラップされていないアクションを報告します。

```html
<ion-button type="button" (click)="vm.refresh()">Refresh</ion-button>
```

コンポーネントまたは ViewModel で Kit の `disableHandler` を公開し、イベントと非同期処理を渡します。

```ts
import { disableHandler } from '@rdlabo/ionic-angular-kit';

// Inside the component or ViewModel:
readonly disableHandler = disableHandler;
```

```html
<ion-button type="button" (click)="vm.disableHandler($event, vm.refresh())">Refresh</ion-button>
```

このルールが検査するのはラッパーの呼び出し方です。フォーム送信は `ion-button type="submit"` から行い、処理をフォームの `(submit)` にまとめます。

## Signal Forms のアダプターに合わせる

既定では、`require-ion-error-text` は `[formField]` を使う Ionic のコントロールに、エラーメッセージの指定を求めます。

[Kit Signal Forms](/ionic-angular-kit/docs/forms) を使う Angular 22 アプリでは、対象のコンポーネントごとに `FormField` と `KitIonicFormField` をインポートし、アプリのプロバイダーに `provideKitIonicSignalForms()` を追加します。そのうえで、HTML 用設定の `rules` を次のように上書きします。

```js
'@rdlabo/rules/require-ion-error-text': [
  'error',
  { formFieldProvidesErrorText: true },
],
```

このオプションは、アダプターがエラーメッセージを設定することを ESLint に伝えます。ESLint はアダプターのインポートやプロバイダーの登録を検証しません。

## ViewModel方針を使う場合は追加する

アプリが `ViewModelStore` を使う場合は、[require-viewmodel](/eslint-plugin-rules/docs/rules/require-viewmodel) と [no-component-writable-signal](/eslint-plugin-rules/docs/rules/no-component-writable-signal) を追加し、アプリの ViewModel 基底クラスに合わせて設定します。`ViewModelStore` はアプリ側で用意します。

## CIで実行する

依存のインストール後、ローカルとCIで実行します。

```sh
npx eslint 'src/**/*.{ts,html}' --max-warnings 0
```

ソースパスはアプリに合わせて調整してください。recommended設定の全体は [ESLintの設定](/eslint-plugin-rules/docs/configuration)、その他の規約は [ルール一覧](/eslint-plugin-rules/docs/rules) を参照してください。
