
package MemoryLane;

import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;


@RestController
@RequestMapping("/api/memories")
public class MemoryController {

    private final MemoryRepository repository;
    private final PhotoRepository photoRepository;

    public MemoryController(MemoryRepository repository,
                            PhotoRepository photoRepository) {
        this.repository = repository;
        this.photoRepository = photoRepository;
    }

    @PostMapping
    public Memory addMemory(@RequestBody Memory memory) {
        return repository.save(memory);
    }

    @GetMapping
    public List<Memory> getMemories() {
        return repository.findAll();
    }

    @PutMapping("/{id}")
    public Memory updateMemory(@PathVariable Long id,
                               @RequestBody Memory updatedMemory) {

        Memory existingMemory = repository.findById(id).orElseThrow();

        existingMemory.setTitle(updatedMemory.getTitle());
        existingMemory.setDescription(updatedMemory.getDescription());
        existingMemory.setCategory(updatedMemory.getCategory());
        existingMemory.setMemoryDate(updatedMemory.getMemoryDate());

        return repository.save(existingMemory);
    }

    @DeleteMapping("/{id}")
    public void deleteMemory(@PathVariable Long id) throws IOException {

        Memory memory = repository.findById(id).orElseThrow();

        List<Photo> photos = photoRepository.findByMemoryId(id);

        for (Photo photo : photos) {
            Path filePath = Paths.get(photo.getFilePath());
            Files.deleteIfExists(filePath);
        }

        photoRepository.deleteAll(photos);
        repository.delete(memory);
    }
}


