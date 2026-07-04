import http from 'http'
import fs from 'fs'
import path from 'path'

const CACHE_FILE = path.join(process.cwd(), '.proxy-cache.json');

function loadCache(){
    if(!fis.exists(CACHE_FILE))return{};
    try{
        return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    }catch{
        return{};
    }
}

function saveCache(cache){
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache,null,2));
}

function clearCache(){
    if(fs.existsSync(CACHE_FILE)){
        fs.unlinkSync(CACHE_FILE);
    }
    console.log('Cache cleared!');
}
