import * as vscode from 'vscode';

const SNIPPET_KEY = 'component-master.snippets';

interface Snippet {
	id: string;
	title: string;
	keycode: string;
	languages: string[];
	content: string;
}

function getSnippets(context: vscode.ExtensionContext): Snippet[] {
	return context.globalState.get<Snippet[]>(SNIPPET_KEY, []);
}

async function saveSnippet(
	context: vscode.ExtensionContext,
	snippet: Snippet
) {
	const snippets = getSnippets(context);
	snippets.push(snippet);
	await context.globalState.update(SNIPPET_KEY, snippets);
}

async function saveSnippets(
	ctx: vscode.ExtensionContext,
	snippets: Snippet[]
) {
	await ctx.globalState.update(SNIPPET_KEY, snippets);
}

export {saveSnippet, getSnippets, saveSnippets};