const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const PORT = 3000;
const url = 'mongodb://127.0.0.1:27017';
const dbName = 'science_journal';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));

let db, articlesCollection;

async function connectDB() {
    const client = new MongoClient(url);
    await client.connect();
    db = client.db(dbName);
    articlesCollection = db.collection('articles');
    console.log('✅ База данных подключена');
}

async function getAllAuthors() {
    const authors = await articlesCollection.distinct('authors');
    return authors.sort();
}

function formatArticles(articles) {
    return articles.map((article, idx) => ({
        id: idx + 1,
        title: article.title,
        authors: article.authors.join(', '),
        publicationDate: article.publicationDate ? article.publicationDate.toISOString().split('T')[0] : 'Дата не указана'
    }));
}

// Главная страница
app.get('/', async (req, res) => {
    try {
        const authors = await getAllAuthors();
        res.render('index', { 
            articles: [], 
            authors, 
            searchTitle: '', 
            selectedAuthor: '',
            message: 'Нажмите "Список статей" для просмотра'
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Ошибка сервера');
    }
});

// Список всех статей
app.post('/articles', async (req, res) => {
    try {
        const allArticles = await articlesCollection.find({}).toArray();
        const formatted = formatArticles(allArticles);
        const authors = await getAllAuthors();
        res.render('index', { 
            articles: formatted, 
            authors, 
            searchTitle: '', 
            selectedAuthor: '',
            message: `Найдено статей: ${formatted.length}`
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Ошибка сервера');
    }
});

// Поиск по названию
app.post('/search-title', async (req, res) => {
    const searchText = req.body.searchTitle || '';
    try {
        let query = {};
        if (searchText.trim() !== '') {
            query = { title: { $regex: searchText, $options: 'i' } };
        }
        const foundArticles = await articlesCollection.find(query).toArray();
        const formatted = formatArticles(foundArticles);
        const authors = await getAllAuthors();
        res.render('index', { 
            articles: formatted, 
            authors, 
            searchTitle: searchText, 
            selectedAuthor: '',
            message: formatted.length > 0 ? `Найдено по названию "${searchText}": ${formatted.length}` : `По запросу "${searchText}" ничего не найдено`
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Ошибка сервера');
    }
});

// Поиск по автору
app.post('/search-author', async (req, res) => {
    const selectedAuthor = req.body.authorName || '';
    try {
        let query = {};
        if (selectedAuthor.trim() !== '') {
            query = { authors: selectedAuthor };
        }
        const foundArticles = await articlesCollection.find(query).toArray();
        const formatted = formatArticles(foundArticles);
        const authors = await getAllAuthors();
        res.render('index', { 
            articles: formatted, 
            authors, 
            searchTitle: '', 
            selectedAuthor,
            message: formatted.length > 0 ? `Статей автора "${selectedAuthor}": ${formatted.length}` : `У автора "${selectedAuthor}" нет статей`
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Ошибка сервера');
    }
});

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Сервер запущен: http://localhost:${PORT}`);
    });
});