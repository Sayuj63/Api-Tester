export async function uploadMedia(mediaFile) {
    let refPath = firebaseConfig.storageBucket().ref().child('media');
    let mediaUrl = await refPath.put(mediaFile).getDownloadURL();
    window.urlPath=mediaURL
    
}