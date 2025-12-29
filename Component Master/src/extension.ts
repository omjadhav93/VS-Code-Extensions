import * as vscode from 'vscode';
import { saveSnippet, getSnippets, saveSnippets } from './snippet';

function getCodePreview(code: string, maxLines = 10): string {
	const lines = code.split('\n');
	const preview = lines.slice(0, maxLines).join('\n');

	if (lines.length > maxLines) {
		return preview + '\n. . .';
	}

	return preview;
}

function preview(code: string, lines = 5) {
	const arr = code.split('\n');
	return arr.slice(0, lines).join('\n') +
		(arr.length > lines ? '\n…' : '');
}

export async function activate(context: vscode.ExtensionContext) {

	const saveSnippetCommand = vscode.commands.registerCommand(
		'component-master.saveSnippet',
		async () => {
			const editor = vscode.window.activeTextEditor;
			if (!editor || editor.selection.isEmpty) {
				vscode.window.showErrorMessage('Select code to save as snippet.');
				return;
			}

			const content = editor.document.getText(editor.selection);

			// Step 1: Title
			const title = await vscode.window.showInputBox({
				prompt: 'Enter snippet title',
				placeHolder: 'React Card Component'
			});
			if (!title) { return; }

			// Step 2: Keycode
			const keycode = await vscode.window.showInputBox({
				prompt: 'Enter snippet keycode',
				placeHolder: 'react'
			});
			if (!keycode) { return; }

			// Step 3: Languages
			const languages = await vscode.window.showQuickPick(
				['javascript', 'typescript', 'html', 'css', 'plaintext'],
				{
					canPickMany: true,
					placeHolder: 'Select supported languages'
				}
			);
			if (!languages || languages.length === 0) { return; }

			const snippet = {
				id: Date.now().toString(),
				title,
				keycode,
				languages,
				content
			};

			await saveSnippet(context, snippet);

			vscode.window.showInformationMessage(
				`✅ Snippet "${title}" saved`
			);
		}
	);

	const provider = vscode.languages.registerCompletionItemProvider(
		[{ scheme: 'file' }, { scheme: 'untitled' }],
		{
			provideCompletionItems(document) {

				const snippets = getSnippets(context);
				const currentLanguage = document.languageId;

				const filteredSnippets = snippets.filter(snippet =>
					snippet.languages.includes(currentLanguage) ||
					snippet.languages.includes('plaintext')
				);

				return filteredSnippets.map(snippet => {
					const item = new vscode.CompletionItem(
						snippet.keycode,
						vscode.CompletionItemKind.Snippet
					);

					item.insertText = new vscode.SnippetString(snippet.content);
					item.detail = snippet.title;

					const previewCode = getCodePreview(snippet.content, 10);

					item.documentation = new vscode.MarkdownString(
						`## 📦 Component Master — ${snippet.title}\n\n` +
						`**Keycode:** \`${snippet.keycode}\`  \n` +
						`**Languages:** ${snippet.languages.join(', ')}\n\n` +
						`**Description:**\n` +
						`${snippet.title} — saved snippet for quick insertion and reuse.\n\n` +
						`---\n\n` +
						`**Preview:**\n\n` +
						`\`\`\`${currentLanguage}\n` +
						`${previewCode}\n` +
						`\`\`\`\n\n` +
						`---\n\n` +
						`**How to insert:** Type the keycode and choose the completion (or press Enter).\n`
					);

					return item;
				});
			}
		}
	);

	const manageSnippets = vscode.commands.registerCommand(
		'component-master.manageSnippets',
		async () => {

			let snippets = getSnippets(context);

			const pick = await vscode.window.showQuickPick(
				snippets.map((s, i) => ({
					label: `[${i + 1}] ${s.keycode}`,
					description: s.title,
					detail: preview(s.content),
					snippet: s
				})),
				{
					matchOnDescription: true,
					matchOnDetail: true,
					placeHolder: 'Search snippets by title, keycode, content'
				}
			);

			if (!pick) { return; }

			const action = await vscode.window.showQuickPick(
				[
					'✏ Edit',
					'⬆ Move Up',
					'⬇ Move Down',
					'🗑 Delete'
				],
				{ placeHolder: 'Choose action' }
			);

			if (!action) { return; }

			const index = snippets.findIndex(s => s.id === pick.snippet.id);

			if (action === '✏ Edit') {
				const newTitle = await vscode.window.showInputBox({
					value: pick.snippet.title,
					prompt: 'Edit title'
				});
				if (!newTitle) { return; }

				const newKeycode = await vscode.window.showInputBox({
					value: pick.snippet.keycode,
					prompt: 'Edit keycode'
				});
				if (!newKeycode) { return; }

				const doc = await vscode.workspace.openTextDocument({
					content: pick.snippet.content,
					language: 'plaintext'
				});
				await vscode.window.showTextDocument(doc);

				const updated = await vscode.window.showInformationMessage(
					'Save changes?',
					'Yes',
					'Cancel'
				);

				if (updated !== 'Yes') { return; }

				snippets[index] = {
					...pick.snippet,
					title: newTitle,
					keycode: newKeycode,
					content: doc.getText()
				};
			}

			if (action === '⬆ Move Up' && index > 0) {
				[snippets[index - 1], snippets[index]] =
					[snippets[index], snippets[index - 1]];
			}

			if (action === '⬇ Move Down' && index < snippets.length - 1) {
				[snippets[index + 1], snippets[index]] =
					[snippets[index], snippets[index + 1]];
			}

			if (action === '🗑 Delete') {
				const confirm = await vscode.window.showWarningMessage(
					'Delete snippet?',
					'Yes',
					'No'
				);
				if (confirm === 'Yes') {
					snippets.splice(index, 1);
				}
			}

			await saveSnippets(context, snippets);
		}
	);


	context.subscriptions.push(saveSnippetCommand);
	context.subscriptions.push(provider);
	context.subscriptions.push(manageSnippets);
}

// This method is called when your extension is deactivated
export function deactivate() { }
