package com.prodesign.cad.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

@Entity
@Table(name = "layers", indexes = {
    @Index(name = "idx_layer_project", columnList = "project_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Layer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Builder.Default
    private int ordering = 0;

    @Builder.Default
    private boolean visible = true;

    @Builder.Default
    private boolean locked = false;

    @Column(length = 10)
    @Builder.Default
    private String lineColor = "#000000";

    @Column(length = 10)
    @Builder.Default
    private String fillColor = "#FFFFFF";

    @Builder.Default
    private double lineWeight = 0.5;

    @Builder.Default
    private double transparency = 0.0;

    @Builder.Default
    private String lineStyle = "solid";

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    public static Layer createDefault(Project project, int order) {
        return Layer.builder()
            .name("Layer " + (order + 1))
            .project(project)
            .ordering(order)
            .visible(true)
            .locked(false)
            .lineColor("#047857")
            .fillColor("#FFFFFF")
            .lineWeight(0.5)
            .transparency(0.0)
            .lineStyle("solid")
            .build();
    }
}
