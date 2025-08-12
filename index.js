document.addEventListener('DOMContentLoaded', () => {
    // DOM 
    const textInput = document.getElementById('text-input');
    const tokenizationMethodSelect = document.getElementById('tokenization-method');
    const outputContainer = document.getElementById('output-container');
    const encodedContainer = document.getElementById('encoded-tokens-container');
    const decodedContainer = document.getElementById('decoded-tokens-container');
    const tokenCountBadge = document.getElementById('token-count-badge');
    const methodDescription = document.getElementById('method-description');
    const copyButton = document.getElementById('copy-button');
    const copyFeedback = document.getElementById('copy-feedback');

    const tokenizeBPE = (text) => {
        const regex = /'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;
        return text.match(regex) || [];
    };
    const tokenizeWordPiece = (text) => {
        const tokens = [];
        const words = text.split(/(\s+)/); // Split by whitespace, keeping the spaces
        const vocab = new Set(['token', 'ization', 'is', 'in', 'terest', 'ing']);

        words.forEach(word => {
            if (/\s+/.test(word) || word === '') { // Keep whitespace as tokens
                tokens.push(word);
                return;
            }
            let currentWord = word;
            while(currentWord.length > 0) {
                let found = false;
                for (let i = currentWord.length; i > 0; i--) {
                    const subword = (tokens.length > 0 && !/\s+/.test(tokens[tokens.length-1])) ? '##' + currentWord.substring(0, i) : currentWord.substring(0, i);
                    const plainSubword = currentWord.substring(0, i);
                    if (vocab.has(plainSubword)) {
                        tokens.push(subword.replace('####', '##'));
                        currentWord = currentWord.substring(i);
                        found = true;
                        break;
                    }
                }
                if (!found) {
                    // If no part is in vocab, treat the whole word as unknown
                    tokens.push(currentWord);
                    break;
                }
            }
        });
        return tokens.filter(t => t);
    };

    const tokenizeSentencePiece = (text) => {
        const textWithSpaceSymbol = text.replace(/\s/g, ' ');
        return textWithSpaceSymbol.split('');
    };

    const stringToColor = (str) => {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
        }
        let color = '#';
        for (let i = 0; i < 3; i++) {
            const value = (hash >> (i * 8)) & 0xFF;
            color += ('00' + value.toString(16)).substr(-2);
        }
        return color;
    };

    const updateVisualization = () => {
        const text = textInput.value;
        const method = tokenizationMethodSelect.value;
        
        let tokens = [];

        if (text.length === 0) {
            outputContainer.innerHTML = '<p class="text-slate-400">Your tokens will appear here...</p>';
            encodedContainer.innerHTML = '<p class="text-slate-400">Encoded token IDs will appear here...</p>';
            decodedContainer.innerHTML = '<p class="text-slate-400">Reconstructed text will appear here...</p>';
            tokenCountBadge.textContent = '0 tokens';
            return;
        }
        switch (method) {
            case 'bpe':
                tokens = tokenizeBPE(text);
                break;
            case 'wordpiece':
                tokens = tokenizeWordPiece(text);
                break;
            case 'sentencepiece':
                tokens = tokenizeSentencePiece(text);
                break;
        }
        outputContainer.innerHTML = '';
        tokens.forEach(token => {
            const tokenEl = document.createElement('span');
            tokenEl.className = 'token';
            const displayToken = token.replace(/ /g, ' ');
            tokenEl.textContent = displayToken;
            tokenEl.style.backgroundColor = stringToColor(token);
            outputContainer.appendChild(tokenEl);
        });
        tokenCountBadge.textContent = `${tokens.length} tokens`;
        const vocab = new Map();
        let nextId = 0;
        const encodedIds = tokens.map(token => {
            if (!vocab.has(token)) {
                vocab.set(token, nextId++);
            }
            return vocab.get(token);
        });
        encodedContainer.textContent = `[${encodedIds.join(', ')}]`;

        const decodedText = tokens.join('').replace(/ /g, ' ').replace(/##/g, '');
        decodedContainer.textContent = decodedText;
    };
    
    const updateMethodDescription = () => {
        const selectedOption = tokenizationMethodSelect.options[tokenizationMethodSelect.selectedIndex];
        const description = selectedOption.getAttribute('data-description');
        methodDescription.textContent = description;
    };

    textInput.addEventListener('input', updateVisualization);
    tokenizationMethodSelect.addEventListener('change', () => {
        updateMethodDescription();
        updateVisualization();
    });
    copyButton.addEventListener('click', () => {
        const textToCopy = encodedContainer.textContent;
        // Using the Clipboard API
        navigator.clipboard.writeText(textToCopy).then(() => {
            // Show feedback
            copyFeedback.style.display = 'block';
            setTimeout(() => {
                copyFeedback.style.display = 'none';
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            // Fallback for older browsers
            try {
                const textArea = document.createElement("textarea");
                textArea.value = textToCopy;
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                // Show feedback
                copyFeedback.style.display = 'block';
                setTimeout(() => {
                    copyFeedback.style.display = 'none';
                }, 2000);
            } catch (e) {
                console.error('Fallback copy failed', e);
            }
        });
    });

    updateMethodDescription();
    updateVisualization(); 
});
