
package MemoryLane;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/photos")
public class PhotoController {

    private final PhotoRepository photoRepository;
    private final MemoryRepository memoryRepository;

    @Value("${memorylane.upload-dir:uploads}")
    private String uploadDirectory;

    public PhotoController(PhotoRepository photoRepository,
                           MemoryRepository memoryRepository) {
        this.photoRepository = photoRepository;
        this.memoryRepository = memoryRepository;
    }

    @PostMapping("/upload/{memoryId}")
    public Photo uploadPhoto(
            @RequestParam("file") MultipartFile file,
            @PathVariable Long memoryId) throws IOException {

        if (file.isEmpty()) {
            throw new RuntimeException("Please select a photo!");
        }

        Memory memory = memoryRepository.findById(memoryId)
                .orElseThrow(() ->
                        new RuntimeException("Memory not found!"));

        Path uploadFolder = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();

        Files.createDirectories(uploadFolder);

        String originalName = Paths.get(
                file.getOriginalFilename()
        ).getFileName().toString();

        String fileName = UUID.randomUUID()
                + "_" + originalName;

        Path destination = uploadFolder.resolve(fileName);

        Files.copy(
                file.getInputStream(),
                destination,
                StandardCopyOption.REPLACE_EXISTING
        );

        Photo photo = new Photo();
        photo.setFileName(fileName);
        photo.setFilePath(destination.toString());
        photo.setMemory(memory);

        return photoRepository.save(photo);
    }

    @GetMapping("/memory/{memoryId}")
    public List<Photo> getPhotosByMemory(
            @PathVariable Long memoryId) {

        return photoRepository.findByMemoryId(memoryId);
    }

    @GetMapping("/view/{photoId}")
    public ResponseEntity<?> viewPhoto(
            @PathVariable Long photoId) throws IOException {

        Photo photo = photoRepository.findById(photoId)
                .orElse(null);

        if (photo == null) {
            return ResponseEntity.notFound().build();
        }

        Path filePath = Paths.get(photo.getFilePath());

        if (!Files.exists(filePath)) {
            return ResponseEntity.notFound().build();
        }

        Resource resource = new UrlResource(filePath.toUri());

        String fileName = photo.getFileName().toLowerCase();
        MediaType contentType;

        if (fileName.endsWith(".png")) {
            contentType = MediaType.IMAGE_PNG;
        } else if (fileName.endsWith(".jpg")
                || fileName.endsWith(".jpeg")) {
            contentType = MediaType.IMAGE_JPEG;
        } else if (fileName.endsWith(".webp")) {
            contentType = MediaType.parseMediaType("image/webp");
        } else {
            contentType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(contentType)
                .header("Content-Disposition", "inline")
                .body(resource);
    }

    @DeleteMapping("/{photoId}")
    public ResponseEntity<String> deletePhoto(
            @PathVariable Long photoId) throws IOException {

        Photo photo = photoRepository.findById(photoId)
                .orElse(null);

        if (photo == null) {
            return ResponseEntity.notFound().build();
        }

        Path filePath = Paths.get(photo.getFilePath());

        Files.deleteIfExists(filePath);

        photoRepository.delete(photo);

        return ResponseEntity.ok(
                "Photo deleted successfully!"
        );
    }
}
